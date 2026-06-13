# SAFORA AI Server (driver monitoring)

FastAPI service that runs the driver-behavior model (drowsiness / distraction /
drunk / normal) on camera frames sent by the web app's Monitoring screen.

The web app talks to it via `NEXT_PUBLIC_AI_SERVER_URL`. If that's unset it
falls back to `http://localhost:8000` in dev and the hosted demo Space in prod —
**for production you should self-host this and set the env var** so monitoring
doesn't depend on an external demo that can disappear.

## Endpoints
- `GET /health` — readiness probe (used by the app before streaming frames)
- `POST /predict` — `{ "image": "<base64 jpeg>" }` → mood/alertness prediction
- `POST /reset` — clear the LSTM frame buffer

## Run locally
```bash
cd ai-server
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
MODEL_TYPE=LSTM CORS_ORIGINS=http://localhost:3000 uvicorn server:app --port 8000
```

## Run with Docker
```bash
cd ai-server
docker build -t safora-ai .
docker run -p 8000:8000 -e CORS_ORIGINS=https://your-app-domain.com safora-ai
```
The Dockerfile bundles the trained models from `driver_training/saved_models/`,
so the image is self-contained (no download needed at runtime).

## Configuration (env vars)
| Var | Default | Purpose |
|-----|---------|---------|
| `MODEL_TYPE` | `LSTM` | `LSTM` (Keras-on-Torch) or `YOLO` |
| `MODEL_PATH` | derived from `MODEL_TYPE` | Override the model file path |
| `CORS_ORIGINS` | `http://localhost:3000` | Comma-separated allowed web-app origins |

## Wire the web app to your server
After deploying (Fly.io, Railway, Render, a VM, etc.), set in the Next.js app's env:
```
NEXT_PUBLIC_AI_SERVER_URL=https://your-ai-server-domain
```
and add the web app's origin to this server's `CORS_ORIGINS`. The Monitoring
screen degrades gracefully ("AI Server Starting…") if the server is unreachable.
