FROM python:3.11-slim

WORKDIR /app

RUN apt-get update && apt-get install -y libgl1-mesa-glx libglib2.0-0 && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY server.py .
# Bundle the trained models so the image is self-contained.
COPY driver_training/ ./driver_training/

# LSTM (Keras-on-Torch) is the default; override with MODEL_TYPE=YOLO if desired.
ENV MODEL_TYPE=LSTM
# Set CORS_ORIGINS to your deployed web app origin(s), comma-separated, at runtime.
ENV CORS_ORIGINS=http://localhost:3000

EXPOSE 8000

CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8000"]
