from contextlib import asynccontextmanager
from collections import deque
import base64
import numpy as np
import cv2
import os
from typing import List, Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# ── 1. Setup Environment & Backend ──────────────────────────────────────────
try:
    from dotenv import load_dotenv
    _env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".env.local")
    load_dotenv(_env_path)
except ImportError:
    pass

# Choose Model Type: YOLO or LSTM
# Note: For LSTM on Python 3.14, we must use the Torch backend for Keras
MODEL_TYPE = os.environ.get("MODEL_TYPE", "YOLO").upper()
if MODEL_TYPE == "LSTM":
    os.environ["KERAS_BACKEND"] = "torch"

from ultralytics import YOLO

# ── 2. Configuration ────────────────────────────────────────────────────────
MODEL_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "driver_training")

if MODEL_TYPE == "YOLO":
    DEFAULT_PATH = os.path.join(MODEL_DIR, "saved_models", "driver_behavior_6class_best.pt")
else:
    DEFAULT_PATH = os.path.join(MODEL_DIR, "saved_models", "lstm_driver_45frames.h5")

MODEL_PATH = os.environ.get("MODEL_PATH", DEFAULT_PATH)
ALLOWED_ORIGINS = os.environ.get("CORS_ORIGINS", "http://localhost:3000").split(",")

# ── 3. State & Models ───────────────────────────────────────────────────────
# Native classes of the DMD 6-class YOLO model (driver_behavior_6class_best.pt).
CLASS_NAMES = {
    0: "DangerousDriving",
    1: "Distracted",
    2: "Drinking",
    3: "SafeDriving",
    4: "SleepyDriving",
    5: "Yawn",
}

# Each model class maps to the legacy alert keyword the frontend already keys on
# (see MonitoringScreen: 'drunk' | 'drowsy' | 'distraction' | 'normal'). This keeps
# the richer 6-class model fully usable without changing the web app's alert logic.
ALERT_KEYWORD = {
    "SafeDriving": "normal",
    "Distracted": "distraction",
    "DangerousDriving": "distraction",  # reckless → surface as a distraction alert
    "Drinking": "drunk",                # impaired → critical, immediate-SOS path
    "SleepyDriving": "drowsy",
    "Yawn": "drowsy",                   # yawning is an early drowsiness signal
}

# Display mood per native class.
CLASS_MOODS = {
    "DangerousDriving": {"mood": "Reckless", "emoji": "⚠️", "alertness": "Critical"},
    "Distracted":       {"mood": "Distracted", "emoji": "📱", "alertness": "Low"},
    "Drinking":         {"mood": "Impaired", "emoji": "🍺", "alertness": "Critical"},
    "SafeDriving":      {"mood": "Alert", "emoji": "😊", "alertness": "High"},
    "SleepyDriving":    {"mood": "Tired", "emoji": "😴", "alertness": "Low"},
    "Yawn":             {"mood": "Yawning", "emoji": "🥱", "alertness": "Medium"},
}
DEFAULT_MOOD = CLASS_MOODS["SafeDriving"]

ai_model = None
LSTM_FRAME_COUNT = 45
frame_buffer = deque(maxlen=LSTM_FRAME_COUNT)

def load_ai_model():
    """Unified model loader for YOLO and Keras-LSTM."""
    global ai_model
    if not os.path.exists(MODEL_PATH):
        print(f"❌ ERROR: Model file not found at: {MODEL_PATH}")
        return

    try:
        if MODEL_TYPE == "YOLO":
            ai_model = YOLO(MODEL_PATH)
            print(f"✅ YOLO model loaded successfully from {MODEL_PATH}")
        else:
            import keras
            ai_model = keras.models.load_model(MODEL_PATH, compile=False)
            print(f"✅ LSTM model loaded (Keras 3 + Torch Backend) from {MODEL_PATH}")
    except Exception as e:
        print(f"❌ CRITICAL ERROR loading model: {e}")

# ── 4. Inference Logic ──────────────────────────────────────────────────────

def run_yolo_inference(img: np.ndarray):
    if ai_model is None: return "normal", 0.0, []
    
    results = ai_model(img, imgsz=320, conf=0.5, verbose=False)
    all_detections = []
    best_class, best_conf = "SafeDriving", 0.0

    for r in results:
        if r.boxes:
            for box in r.boxes:
                cls_id = int(box.cls[0])
                conf = float(box.conf[0])
                name = CLASS_NAMES.get(cls_id, "unknown")
                all_detections.append({"class": name, "confidence": round(conf, 3), "bbox": box.xyxy[0].tolist()})
                if conf > best_conf:
                    best_conf, best_class = conf, name
    return best_class, best_conf, all_detections

def run_lstm_inference(img: np.ndarray):
    if ai_model is None: return "normal", 0.0, []
    
    # 1. Add current frame features to ring buffer
    # Basic feature extraction: Resize and flatten
    feat = cv2.resize(img, (64, 64)).astype(np.float32) / 255.0
    frame_buffer.append(feat.flatten())

    if len(frame_buffer) < LSTM_FRAME_COUNT:
        return None  # Still warming up

    # 2. Predict on the sequence
    try:
        import torch
        sequence = np.array(list(frame_buffer), dtype=np.float32)
        sequence = np.expand_dims(sequence, axis=0) # (1, 45, F)
        
        # Predict using Keras (with Torch backend)
        preds = ai_model.predict(sequence, verbose=0)[0]
        best_idx = np.argmax(preds)
        best_conf = float(preds[best_idx])
        best_class = CLASS_NAMES.get(best_idx, "normal")
        
        all_detections = [{"class": CLASS_NAMES[i], "confidence": round(float(preds[i]), 3)} for i in range(len(preds))]
        return best_class, best_conf, all_detections
    except Exception as e:
        print(f"LSTM Inference error: {e}")
        return "normal", 0.0, []

# ── 5. API Backend ──────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    load_ai_model()
    yield

app = FastAPI(title="SAFORA AI Server", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class FrameRequest(BaseModel):
    image: str

class PredictionResponse(BaseModel):
    success: bool
    prediction: str
    confidence: float
    mood: str
    emoji: str
    alertness: str
    eyes: str
    all_detections: list

@app.get("/health")
async def health():
    return {"status": "ok", "model_loaded": ai_model is not None, "model_type": MODEL_TYPE, "buffer": len(frame_buffer)}

@app.post("/reset")
async def reset():
    frame_buffer.clear()
    return {"status": "buffer cleared"}

@app.post("/predict", response_model=PredictionResponse)
async def predict(req: FrameRequest):
    try:
        # Decode image
        data = req.image.split(",")[1] if "," in req.image else req.image
        img_bytes = base64.b64decode(data)
        img = cv2.imdecode(np.frombuffer(img_bytes, np.uint8), cv2.IMREAD_COLOR)

        if img is None: raise ValueError("Invalid image")

        # Inference
        if MODEL_TYPE == "YOLO":
            res = run_yolo_inference(img)
        else:
            res = run_lstm_inference(img)
            if res is None: # Cooling down / Warming up
                return PredictionResponse(success=False, prediction="normal", confidence=0, mood="Warming up...", emoji="⏳", alertness="--", eyes="--", all_detections=[])

        best_class, best_conf, detections = res
        mood_cfg = CLASS_MOODS.get(best_class, DEFAULT_MOOD)

        # Eye state logic
        eyes = "Open"
        if best_class in ("SleepyDriving", "Yawn") and best_conf > 0.7: eyes = "Closing"
        elif best_class == "Drinking": eyes = "Impaired"

        # `prediction` is the legacy keyword the web app's alert logic keys on.
        return PredictionResponse(
            success=True, prediction=ALERT_KEYWORD.get(best_class, "normal"), confidence=round(best_conf * 100, 1),
            mood=mood_cfg["mood"], emoji=mood_cfg["emoji"], alertness=mood_cfg["alertness"],
            eyes=eyes, all_detections=detections
        )

    except Exception as e:
        print(f"API Error: {e}")
        return PredictionResponse(success=False, prediction="normal", confidence=0, mood="Error", emoji="❌", alertness="--", eyes="--", all_detections=[])

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)