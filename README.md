# SAFORA - AI-Powered Road Safety Companion

A Next.js PWA for road safety with AI-powered features, emergency alerts, trip tracking, and driver monitoring.

## Features

- **AI Chat Assistant** - Gemini-powered safety companion
- **Trip Tracking** - Start/end trips with real-time monitoring
- **Emergency Alerts** - SOS with automatic contact notification (SMS/calls via Twilio)
- **Driver Monitoring** - Speed alerts, fatigue detection, crash detection
- **Emergency Contacts** - Manage trusted contacts for emergencies
- **Live Location Sharing** - Public read-only share link (`/share/<token>`) with auto-updating coordinates
- **AI Server** - Python-based driver mood/fatigue detection

## Tech Stack

- **Frontend:** Next.js 14, React 18, TypeScript, Tailwind CSS, Framer Motion
- **Backend:** Next.js API Routes, NextAuth.js (JWT), MongoDB/Mongoose
- **AI:** Google Gemini AI, Python AI server (mood/fatigue detection)
- **Services:** Cloudinary (images), Twilio (SMS/calls), Nodemailer (email)

## Setup

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.local.example .env.local
# Fill in your MongoDB, Cloudinary, Twilio, Email, and Gemini API keys

# Run development server
npm run dev
```

## AI Server

```bash
cd ai-server
pip install -r requirements.txt
python server.py
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `MONGODB_URI` | yes | MongoDB connection string |
| `NEXTAUTH_SECRET` | yes | NextAuth JWT secret (generate with `openssl rand -base64 32`) |
| `NEXTAUTH_URL` | yes | App URL (e.g. `http://localhost:3000`) |
| `GEMINI_API_KEY` | yes | Google Gemini API key (chat assistant) |
| `CLOUDINARY_CLOUD_NAME` | yes | Cloudinary cloud name (profile images) |
| `CLOUDINARY_API_KEY` | yes | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | yes | Cloudinary API secret |
| `BREVO_API_KEY` | preferred | Brevo (Sendinblue) HTTP API key — preferred since it works on Vercel/serverless |
| `EMAIL_USER` | fallback | SMTP user (Gmail address) — used only if `BREVO_API_KEY` is unset |
| `EMAIL_PASS` | fallback | SMTP app password — used only if `BREVO_API_KEY` is unset |
| `EMAIL_FROM` | optional | Sender email shown to recipients (defaults to `EMAIL_USER`) |
| `TWILIO_ACCOUNT_SID` | optional | Twilio SID (SMS/calls — without it SOS is logged only) |
| `TWILIO_AUTH_TOKEN` | optional | Twilio auth token |
| `TWILIO_PHONE_NUMBER` | optional | Twilio sender phone number |
| `AI_SERVER_URL` | optional | Driver-monitoring AI server URL (defaults to `http://localhost:8000`) |

**Email:** the app prefers `BREVO_API_KEY` because plain SMTP is blocked on most serverless platforms. If unset, it falls back to SMTP using `EMAIL_USER`/`EMAIL_PASS`. Configure exactly one path.

**Twilio (optional):** without credentials, SOS triggers still record events but no real SMS/calls go out.

## Scripts

- `npm run dev` - Development server
- `npm run build` - Production build
- `npm start` - Start production server
