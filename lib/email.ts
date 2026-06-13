import nodemailer from 'nodemailer'

const BREVO_API_KEY = process.env.BREVO_API_KEY
const SENDER_EMAIL = process.env.EMAIL_USER
const SENDER_PASS = process.env.EMAIL_PASS
const SENDER_FROM = process.env.EMAIL_FROM || SENDER_EMAIL

function getTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: SENDER_EMAIL,
      pass: SENDER_PASS,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  })
}

const OTP_HTML = (otp: string) => `
  <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #EDF6F9; border-radius: 16px;">
    <h1 style="color: #0A3D4C; text-align: center;">SAFORA</h1>
    <p style="color: #555; text-align: center;">Your verification code is:</p>
    <div style="background: #0A3D4C; color: white; font-size: 32px; font-weight: bold; text-align: center; padding: 20px; border-radius: 12px; letter-spacing: 8px; margin: 20px 0;">
      ${otp}
    </div>
    <p style="color: #888; text-align: center; font-size: 14px;">This code expires in 10 minutes.</p>
  </div>
`

const RESET_HTML = (resetUrl: string) => `
  <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #EDF6F9; border-radius: 16px;">
    <h1 style="color: #0A3D4C; text-align: center;">SAFORA</h1>
    <p style="color: #555; text-align: center;">Click the button below to reset your password:</p>
    <div style="text-align: center; margin: 24px 0;">
      <a href="${resetUrl}" style="background: #0A3D4C; color: white; padding: 14px 32px; border-radius: 12px; text-decoration: none; font-weight: bold; display: inline-block;">
        Reset Password
      </a>
    </div>
    <p style="color: #888; text-align: center; font-size: 14px;">This link expires in 1 hour. If you didn't request this, ignore this email.</p>
  </div>
`

async function sendViaBrevo(to: string, subject: string, html: string) {
  if (!SENDER_FROM) throw new Error('EMAIL_FROM or EMAIL_USER must be configured for Brevo sender')
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'accept': 'application/json',
      'api-key': BREVO_API_KEY!,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'SAFORA', email: SENDER_FROM },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || `Brevo API error: ${res.status}`)
  }
}

async function sendEmail(to: string, subject: string, html: string) {
  // Prefer Brevo (HTTP, works on serverless platforms like Vercel)
  if (BREVO_API_KEY) {
    await sendViaBrevo(to, subject, html)
    return
  }

  // Fallback to SMTP via nodemailer (local dev / self-hosted)
  if (!SENDER_EMAIL || !SENDER_PASS) {
    throw new Error('Email is not configured. Set BREVO_API_KEY, or EMAIL_USER + EMAIL_PASS.')
  }
  await getTransporter().sendMail({
    from: `"SAFORA App" <${SENDER_FROM}>`,
    to,
    subject,
    html,
  })
}

export async function sendOTPEmail(email: string, otp: string) {
  await sendEmail(email, 'SAFORA - Verify Your Email', OTP_HTML(otp))
}

export async function sendResetEmail(email: string, resetUrl: string) {
  await sendEmail(email, 'SAFORA - Reset Your Password', RESET_HTML(resetUrl))
}

export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}
