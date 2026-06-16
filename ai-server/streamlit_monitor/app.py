# ============================================================================
# SAFORA — Driver Monitoring + Graduated Alert / Emergency-Call layer
# ----------------------------------------------------------------------------
# Existing detection pipeline (preserved): YOLO .pt (per-frame) + LSTM .pt
# (per 40-frame sequence) + scaler.pkl  ->  one combined verdict every 40 frames.
# This file ADDS a graduated alert + Twilio emergency-call system on top of that
# verdict, without changing the detection logic.
#
# ESCALATION MODEL (two-stage, time-based — wall-clock, no blocking loops):
#   1. Unsafe block        -> WARNING immediately (flashing banner + alarm).
#   2. Unsafe persists for  WARN_GRACE_SECONDS  -> a COUNTDOWN_SECONDS countdown
#      to the emergency call begins (live "call in N s" + voice warning).
#   3. Countdown hits 0 with no driver response -> Twilio call + SMS (fire-once).
#   A SAFE block or the DISMISS button at any point fully resets the incident.
#
# NEW SESSION_STATE KEYS:
#   alert_count        - int   : consecutive unsafe blocks with no driver response
#   alert_active       - bool  : True while an unacknowledged unsafe block is live
#   emergency_sent     - bool  : True after Twilio has fired for the current incident
#   last_alert_time    - float : time.time() of the most recent alert trigger
#   unsafe_since       - float : time.time() the current unsafe streak began (None if safe)
#   emergency_contact  - dict  : {"name": str, "phone": str}
#   incident_log       - list[dict] : history of escalated incidents
#   frame_buffer       - list  : rolling per-frame (class, features) for the 40-frame block
#
# REQUIRED st.secrets KEYS (or env vars with the same names):
#   TWILIO_SID    - Twilio Account SID
#   TWILIO_TOKEN  - Twilio Auth Token
#   TWILIO_FROM   - Twilio "from" phone number (E.164, e.g. +12015551234)
#
# Twilio TRIAL accounts can only call/text *verified* numbers. If credentials or
# the emergency contact are missing, the call step is disabled (no crash).
# ============================================================================

from __future__ import annotations

import os
import io
import json
import time
import wave
import math
import struct
import base64
from collections import Counter
from pathlib import Path

# ----------------------------------------------------------------------------
# Paths & constants
# ----------------------------------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent
MODELS_DIR = BASE_DIR.parent / "driver_training" / "saved_models"
CONTACT_FILE = BASE_DIR / "emergency_contact.json"

DEFAULT_YOLO_PATH = str(MODELS_DIR / "driver_behavior_6class_best.pt")
DEFAULT_LSTM_PATH = str(MODELS_DIR / "lstm_driver.pt")      # optional; YOLO-only fallback if absent
DEFAULT_SCALER_PATH = str(MODELS_DIR / "scaler.pkl")        # optional

BLOCK_SIZE = 40          # frames per combined verdict (unchanged from existing pipeline)
FRAMES_PER_TICK = 8      # frames grabbed per Streamlit rerun (keeps each tick short/responsive)

# Final-label -> risk bucket. Anything unknown defaults to WARNING.
RISK_MAP = {
    "SafeDriving":      "SAFE",
    "DangerousDriving": "HIGH",
    "SleepyDriving":    "HIGH",
    "Distracted":       "WARNING",
    "Drinking":         "WARNING",
    "Yawn":             "WARNING",
}
_RISK_SEVERITY = {"SAFE": 0, "WARNING": 1, "HIGH": 2}

# Native classes of the 6-class DMD YOLO model (id -> name).
CLASS_NAMES = {
    0: "DangerousDriving", 1: "Distracted", 2: "Drinking",
    3: "SafeDriving", 4: "SleepyDriving", 5: "Yawn",
}


# ============================================================================
# PURE HELPERS  (no Streamlit calls — importable & unit-testable)
# ============================================================================
def risk_from_label(label: str) -> str:
    """Map a final behaviour label to SAFE / WARNING / HIGH."""
    return RISK_MAP.get(label, "WARNING")


def make_beep_datauri(freq: float = 440.0, duration: float = 0.5,
                      volume: float = 0.5, framerate: int = 44100) -> str:
    """Generate a sine-wave beep as a base64 WAV data-URI (stdlib only — no files)."""
    n_samples = int(framerate * duration)
    fade = max(1, int(0.02 * framerate))  # 20ms fade in/out to avoid clicks
    buf = io.BytesIO()
    w = wave.open(buf, "wb")
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(framerate)
    frames = bytearray()
    for i in range(n_samples):
        env = min(1.0, i / fade, (n_samples - i) / fade)
        sample = int(volume * env * 32767.0 * math.sin(2.0 * math.pi * freq * i / framerate))
        frames += struct.pack("<h", sample)
    w.writeframes(bytes(frames))
    w.close()
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:audio/wav;base64,{b64}"


def combined_verdict(yolo_classes, lstm_label=None, lstm_conf=0.0):
    """
    Combine the per-frame YOLO majority class with the LSTM sequence class into a
    single (final_label, confidence). Safety-first: when the two models disagree,
    pick the higher-risk label so we never under-react to danger.
    """
    if not yolo_classes:
        yolo_label, yolo_conf = "SafeDriving", 0.0
    else:
        counts = Counter(yolo_classes)
        yolo_label, top = counts.most_common(1)[0]
        yolo_conf = top / len(yolo_classes)

    if not lstm_label:
        return yolo_label, round(yolo_conf, 3)

    if lstm_label == yolo_label:
        return yolo_label, round(min(1.0, (yolo_conf + lstm_conf) / 2 + 0.15), 3)

    # Disagreement -> choose the more dangerous; tie -> higher confidence.
    y_sev = _RISK_SEVERITY.get(risk_from_label(yolo_label), 1)
    l_sev = _RISK_SEVERITY.get(risk_from_label(lstm_label), 1)
    if l_sev > y_sev or (l_sev == y_sev and lstm_conf >= yolo_conf):
        return lstm_label, round(lstm_conf, 3)
    return yolo_label, round(yolo_conf, 3)


def build_emergency_messages(label: str, confidence: float,
                             driver_name: str, contact_name: str):
    """Return (twiml, sms_body) for the Twilio voice call + SMS."""
    spoken = (
        f"This is an automated SAFORA driver safety alert. "
        f"The driver, {driver_name or 'your contact'}, appears unresponsive and may be in danger. "
        f"Detected behaviour: {_humanize(label)}. "
        f"Please check on them immediately."
    )
    twiml = (
        f'<Response><Say voice="alice">{spoken}</Say>'
        f'<Pause length="1"/><Say voice="alice">{spoken}</Say></Response>'
    )
    sms = (
        f"🚨 SAFORA EMERGENCY: driver {driver_name or ''} is unresponsive and may be in danger "
        f"(detected: {_humanize(label)}, {confidence:.0%} confidence). Please check on them now."
    ).strip()
    return twiml, sms


def _humanize(label: str) -> str:
    """'SleepyDriving' -> 'sleepy driving'."""
    out = []
    for i, ch in enumerate(label):
        if ch.isupper() and i > 0:
            out.append(" ")
        out.append(ch.lower())
    return "".join(out)


def load_contact(path: Path = CONTACT_FILE) -> dict:
    try:
        with open(path, "r") as f:
            data = json.load(f)
        return {"name": str(data.get("name", "")), "phone": str(data.get("phone", ""))}
    except Exception:
        return {"name": "", "phone": ""}


def save_contact(contact: dict, path: Path = CONTACT_FILE) -> None:
    try:
        with open(path, "w") as f:
            json.dump({"name": contact.get("name", ""), "phone": contact.get("phone", "")}, f)
    except Exception:
        pass


# ============================================================================
# Everything below uses Streamlit. Guarded by __main__ so the pure helpers
# above stay importable for tests (`import app`) without booting Streamlit.
# ============================================================================
def run_app():
    import streamlit as st
    import streamlit.components.v1 as components
    import numpy as np

    st.set_page_config(page_title="SAFORA Driver Monitor", page_icon="🚗", layout="wide")

    # ---- optional auto-refresh (drives the countdown + detection ticks) ----
    try:
        from streamlit_autorefresh import st_autorefresh
        HAS_AUTOREFRESH = True
    except Exception:
        HAS_AUTOREFRESH = False

    # ---- session_state init ------------------------------------------------
    ss = st.session_state
    ss.setdefault("alert_count", 0)
    ss.setdefault("alert_active", False)
    ss.setdefault("emergency_sent", False)
    ss.setdefault("last_alert_time", 0.0)
    ss.setdefault("unsafe_since", None)
    ss.setdefault("emergency_contact", load_contact())
    ss.setdefault("incident_log", [])
    ss.setdefault("frame_buffer", [])
    ss.setdefault("running", False)
    ss.setdefault("last_verdict", None)   # (label, confidence, risk)

    # Pre-render the two beeps once.
    ss.setdefault("beep_warn", make_beep_datauri(440, 0.5))
    ss.setdefault("beep_high", make_beep_datauri(880, 1.0))

    # ------------------------------------------------------------------ utils
    def secret(key: str):
        try:
            if key in st.secrets:
                return st.secrets[key]
        except Exception:
            pass
        return os.environ.get(key)

    def twilio_ready():
        return all(secret(k) for k in ("TWILIO_SID", "TWILIO_TOKEN", "TWILIO_FROM"))

    def reset_incident():
        ss.alert_count = 0
        ss.alert_active = False
        ss.emergency_sent = False
        ss.unsafe_since = None

    # ------------------------------------------------------------- model load
    @st.cache_resource(show_spinner="Loading models…")
    def load_models(yolo_path, lstm_path, scaler_path):
        info = {"yolo": False, "lstm": False, "scaler": False, "msg": []}
        yolo = lstm = scaler = None
        # YOLO (required)
        try:
            from ultralytics import YOLO
            yolo = YOLO(yolo_path)
            info["yolo"] = True
        except Exception as e:
            info["msg"].append(f"YOLO load failed: {e}")
        # LSTM (optional — graceful YOLO-only fallback)
        try:
            import torch
            if os.path.exists(lstm_path):
                try:
                    lstm = torch.jit.load(lstm_path, map_location="cpu")
                except Exception:
                    obj = torch.load(lstm_path, map_location="cpu", weights_only=False)
                    lstm = obj if hasattr(obj, "eval") else None  # need an nn.Module, not a state_dict
                if lstm is not None:
                    lstm.eval()
                    info["lstm"] = True
                else:
                    info["msg"].append("LSTM is a state_dict, not a loadable module — using YOLO-only verdict.")
            else:
                info["msg"].append("No LSTM .pt found — using YOLO-only verdict.")
        except Exception as e:
            info["msg"].append(f"LSTM load skipped: {e}")
        # scaler (optional)
        try:
            if os.path.exists(scaler_path):
                import joblib
                scaler = joblib.load(scaler_path)
                info["scaler"] = True
        except Exception as e:
            info["msg"].append(f"scaler load skipped: {e}")
        return yolo, lstm, scaler, info

    def extract_features(result, n_classes):
        """Per-frame feature vector = YOLO per-class max confidence (len = n_classes).
        NOTE: match this to whatever your LSTM/scaler were trained on."""
        feats = [0.0] * n_classes
        try:
            for box in (result.boxes or []):
                c = int(box.cls[0]); conf = float(box.conf[0])
                if 0 <= c < n_classes:
                    feats[c] = max(feats[c], conf)
        except Exception:
            pass
        return feats

    def lstm_predict(lstm, scaler, feature_seq, names):
        """Run the LSTM over a (BLOCK_SIZE, n_features) sequence -> (label, conf)."""
        if lstm is None or not feature_seq:
            return None, 0.0
        try:
            import torch
            seq = np.asarray(feature_seq, dtype=np.float32)
            if scaler is not None:
                seq = scaler.transform(seq)
            x = torch.from_numpy(seq).float().unsqueeze(0)  # (1, T, F)
            with torch.no_grad():
                out = lstm(x)
            logits = out[0] if isinstance(out, (tuple, list)) else out
            probs = torch.softmax(logits.reshape(-1), dim=0).cpu().numpy()
            idx = int(probs.argmax())
            return names.get(idx, "SafeDriving"), float(probs[idx])
        except Exception:
            return None, 0.0

    # =====================================================================
    # SIDEBAR — settings, emergency contact, credentials, timings
    # =====================================================================
    st.sidebar.title("⚙️ Settings")
    yolo_path = st.sidebar.text_input("YOLO model (.pt)", DEFAULT_YOLO_PATH)
    lstm_path = st.sidebar.text_input("LSTM model (.pt)", DEFAULT_LSTM_PATH)
    scaler_path = st.sidebar.text_input("Scaler (.pkl)", DEFAULT_SCALER_PATH)

    st.sidebar.markdown("### ⏱️ Escalation")
    MAX_ALERTS = st.sidebar.slider("Max alerts before emergency call", 10, 15, 12)
    WARN_GRACE = st.sidebar.slider("Warn-up seconds before countdown", 0, 15, 5)
    COUNTDOWN = st.sidebar.slider("Countdown seconds before call", 10, 30, 20)

    st.sidebar.markdown("### 🆘 Emergency Contact")
    c_name = st.sidebar.text_input("Contact name", ss.emergency_contact.get("name", ""))
    c_phone = st.sidebar.text_input("Contact phone (E.164, +92…)", ss.emergency_contact.get("phone", ""))
    if st.sidebar.button("💾 Save contact"):
        ss.emergency_contact = {"name": c_name.strip(), "phone": c_phone.strip()}
        save_contact(ss.emergency_contact)
        st.sidebar.success("Saved.")
    driver_name = st.sidebar.text_input("Driver name (spoken in call)", "the driver")

    creds_ok = twilio_ready()
    contact_ok = bool(ss.emergency_contact.get("phone"))
    st.sidebar.markdown("### 📞 Twilio")
    st.sidebar.write("Credentials:", "✅ found" if creds_ok else "❌ missing (set TWILIO_SID / TWILIO_TOKEN / TWILIO_FROM)")
    st.sidebar.write("Contact:", "✅ set" if contact_ok else "❌ not set")
    if not (creds_ok and contact_ok):
        st.sidebar.info("Emergency call is DISABLED until both are configured. (Trial Twilio can only reach verified numbers.)")

    # =====================================================================
    # TWILIO EMERGENCY ESCALATION
    # =====================================================================
    def trigger_emergency(final_label, confidence):
        ss.emergency_sent = True  # fire-once guard (set FIRST, before any I/O)
        contact = ss.emergency_contact
        if not (twilio_ready() and contact.get("phone")):
            st.error("🚫 Emergency reached, but Twilio credentials/contact are missing — call not placed.")
            ss.incident_log.append({
                "time": time.strftime("%Y-%m-%d %H:%M:%S"), "behaviour": final_label,
                "confidence": round(confidence, 3), "contact": contact.get("phone", ""),
                "status": "skipped: no credentials/contact",
            })
            return
        twiml, sms = build_emergency_messages(final_label, confidence, driver_name, contact.get("name", ""))
        call_status = sms_status = "n/a"
        try:
            from twilio.rest import Client
            client = Client(secret("TWILIO_SID"), secret("TWILIO_TOKEN"))
            frm = secret("TWILIO_FROM")
            try:
                call = client.calls.create(twiml=twiml, to=contact["phone"], from_=frm)
                call_status = f"call:{call.sid}"
            except Exception as e:
                call_status = f"call failed: {e}"
            try:
                msg = client.messages.create(body=sms, to=contact["phone"], from_=frm)
                sms_status = f"sms:{msg.sid}"
            except Exception as e:
                sms_status = f"sms failed: {e}"
            if call_status.startswith("call:") or sms_status.startswith("sms:"):
                st.success(f"📞 Emergency contact notified — {contact.get('name','')} ({contact['phone']}).")
            else:
                st.error(f"Twilio error — {call_status} | {sms_status}")
        except Exception as e:
            st.error(f"Twilio client error: {e}")
            call_status = f"client error: {e}"
        ss.incident_log.append({
            "time": time.strftime("%Y-%m-%d %H:%M:%S"), "behaviour": final_label,
            "confidence": round(confidence, 3), "contact": contact.get("phone", ""),
            "status": f"{call_status} | {sms_status}",
        })

    # =====================================================================
    # GRADUATED ALERT — two-stage, time-based
    # =====================================================================
    def play_audio(src, voice=False, nonce=""):
        speak = (
            "<script>try{var u=new SpeechSynthesisUtterance("
            "'Warning: unsafe driving detected, please respond.');"
            "window.speechSynthesis.cancel();window.speechSynthesis.speak(u);}catch(e){}</script>"
        ) if voice else ""
        components.html(
            f"<audio autoplay src='{src}'></audio>{speak}<!-- {nonce} -->", height=0,
        )

    def handle_alert(risk_level, final_label, confidence, banner, audio_slot):
        now = time.time()

        if risk_level == "SAFE":
            reset_incident()
            banner.markdown(
                "<div style='background:#1B9A8E;color:#fff;padding:14px 18px;border-radius:12px;"
                "font-weight:700;font-size:18px'>✅ Safe Driving</div>",
                unsafe_allow_html=True)
            return

        # ---- UNSAFE (WARNING or HIGH) ----
        ss.alert_active = True
        ss.last_alert_time = now
        if ss.unsafe_since is None:
            ss.unsafe_since = now
        ss.alert_count += 1

        elapsed = now - ss.unsafe_since
        is_high = risk_level == "HIGH"

        # Stage 2? countdown begins after the warn-up grace period.
        in_countdown = elapsed >= WARN_GRACE
        remaining = max(0, int(round(COUNTDOWN - (elapsed - WARN_GRACE)))) if in_countdown else None

        bg = "#D32F2F" if is_high else "#FF9800"
        fg = "#fff" if is_high else "#1a1a1a"
        blink = ("animation:blink .8s steps(1) infinite;"
                 "@keyframes blink{0%,100%{opacity:1}50%{opacity:.4}}") if is_high else ""
        text = (f"⚠️ ALERT [{risk_level}]: {final_label} detected "
                f"({confidence:.0%} confidence) — Alert {ss.alert_count}/{MAX_ALERTS}")
        countdown_html = ""
        if in_countdown:
            countdown_html = (f"<div style='font-size:30px;margin-top:6px'>"
                              f"☎️ Emergency call in {remaining}s</div>")
        banner.markdown(
            f"<style>.saf-alert{{{blink}}}</style>"
            f"<div class='saf-alert' style='background:{bg};color:{fg};padding:16px 20px;"
            f"border-radius:12px;font-weight:800;font-size:20px'>{text}{countdown_html}</div>",
            unsafe_allow_html=True)

        # Audio: 880Hz for HIGH (+ voice past the halfway mark / in countdown), else 440Hz.
        if is_high:
            play_audio(ss.beep_high, voice=(in_countdown or ss.alert_count >= MAX_ALERTS // 2),
                       nonce=f"{ss.alert_count}-{remaining}")
        else:
            play_audio(ss.beep_warn, voice=False, nonce=f"{ss.alert_count}")

        # Emergency gate: time-based (countdown elapsed) OR the count safety-net.
        time_up = in_countdown and remaining is not None and remaining <= 0
        count_up = ss.alert_count >= MAX_ALERTS
        if (time_up or count_up) and not ss.emergency_sent:
            trigger_emergency(final_label, confidence)

    # =====================================================================
    # MAIN UI
    # =====================================================================
    st.title("🚗 SAFORA — Driver Monitoring & Emergency Alert")
    yolo, lstm, scaler, info = load_models(yolo_path, lstm_path, scaler_path)
    for m in info["msg"]:
        st.caption("ℹ️ " + m)
    if not info["yolo"]:
        st.error("YOLO model failed to load — fix the path in the sidebar.")
        st.stop()
    st.caption(f"Models — YOLO ✅ | LSTM {'✅' if info['lstm'] else '— (YOLO-only)'} "
               f"| scaler {'✅' if info['scaler'] else '—'}")
    names = getattr(yolo, "names", CLASS_NAMES) or CLASS_NAMES

    col1, col2 = st.columns([2, 1])
    with col1:
        src_choice = st.radio("Source", ["Webcam", "Upload video"], horizontal=True)
        video_file = st.file_uploader("Video", type=["mp4", "mov", "avi"]) if src_choice == "Upload video" else None
        cstart, cstop = st.columns(2)
        if cstart.button("▶️ Start", use_container_width=True):
            ss.running = True
        if cstop.button("⏹️ Stop", use_container_width=True):
            ss.running = False
        frame_slot = st.empty()
        status_slot = st.empty()
    with col2:
        banner_slot = st.empty()
        audio_slot = st.empty()
        # Driver-response control lives OUTSIDE the detection tick so the click
        # is always captured by Streamlit's rerun model.
        if ss.alert_active:
            if st.button("✅ I'M AWAKE / DISMISS", key=f"dismiss_{ss.alert_count}",
                         use_container_width=True, type="primary"):
                reset_incident()
                st.rerun()
        st.markdown("#### 🗒️ Incident log")
        if ss.incident_log:
            st.dataframe(ss.incident_log[-8:], use_container_width=True, height=200)
        else:
            st.caption("No escalations yet.")

    # Re-render the live banner from persisted state every run (e.g. after a tick).
    if ss.last_verdict:
        lbl, conf, rk = ss.last_verdict
        handle_alert(rk, lbl, conf, banner_slot, audio_slot)

    # --------------------- detection tick (bounded; no infinite loop) -------
    def grab_and_detect():
        import cv2
        cap = None
        try:
            if src_choice == "Upload video":
                if video_file is None:
                    status_slot.warning("Upload a video to start.")
                    return
                tmp = BASE_DIR / "_uploaded_video"
                with open(tmp, "wb") as f:
                    f.write(video_file.getbuffer())
                cap = cv2.VideoCapture(str(tmp))
                pos = ss.get("video_pos", 0)
                cap.set(cv2.CAP_PROP_POS_FRAMES, pos)
            else:
                cap = cv2.VideoCapture(0)
            if not cap or not cap.isOpened():
                status_slot.error("Could not open the video source (no webcam / bad file).")
                ss.running = False
                return

            last_frame = None
            for _ in range(FRAMES_PER_TICK):
                ok, frame = cap.read()
                if not ok:
                    ss["video_pos"] = 0
                    break
                res = yolo(frame, imgsz=320, conf=0.45, verbose=False)[0]
                cls = [names.get(int(b.cls[0]), "SafeDriving") for b in (res.boxes or [])]
                frame_cls = Counter(cls).most_common(1)[0][0] if cls else "SafeDriving"
                ss.frame_buffer.append((frame_cls, extract_features(res, len(names))))
                last_frame = res.plot()

            if src_choice == "Upload video":
                ss["video_pos"] = ss.get("video_pos", 0) + FRAMES_PER_TICK

            if last_frame is not None:
                frame_slot.image(last_frame, channels="BGR", caption="Live detection", use_container_width=True)

            # Complete 40-frame block?
            if len(ss.frame_buffer) >= BLOCK_SIZE:
                block = ss.frame_buffer[-BLOCK_SIZE:]
                ss.frame_buffer = []
                yolo_classes = [c for c, _ in block]
                feats = [f for _, f in block]
                lstm_label, lstm_conf = lstm_predict(lstm, scaler, feats, names)
                final_label, confidence = combined_verdict(yolo_classes, lstm_label, lstm_conf)
                risk = risk_from_label(final_label)
                ss.last_verdict = (final_label, confidence, risk)
                status_slot.info(f"Block verdict: **{final_label}** ({confidence:.0%}) → risk **{risk}**"
                                 + (f" · LSTM:{lstm_label}" if lstm_label else " · YOLO-only"))
                st.rerun()  # surface the verdict/alert through the normal flow
        finally:
            if cap is not None:
                cap.release()

    if ss.running:
        status_slot.caption("🟢 Monitoring… (press Stop to end)")
        grab_and_detect()
        # Drive the next tick / live countdown without a blocking sleep.
        if HAS_AUTOREFRESH:
            st_autorefresh(interval=1000, key="tick")
        else:
            st.caption("Install `streamlit-autorefresh` for continuous monitoring, "
                       "or press Start again to process the next block.")
    else:
        status_slot.caption("⚪ Stopped.")


if __name__ == "__main__":
    run_app()
