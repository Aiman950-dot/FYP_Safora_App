import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { connectDB } from '@/lib/db'
import User from '@/lib/models/User'
import UserSettings from '@/lib/models/UserSettings'
import { signupSchema } from '@/lib/validators'
import { sendOTPEmail, generateOTP } from '@/lib/email'
import { rateLimitFromRequest } from '@/lib/rateLimit'

export async function POST(req: NextRequest) {
  try {
    const rl = await rateLimitFromRequest(req, 'signup', 5, 60 * 60 * 1000)
    if (!rl.ok) {
      return NextResponse.json(
        { success: false, error: 'Too many signup attempts. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } },
      )
    }
    const body = await req.json()
    const parsed = signupSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.issues[0].message }, { status: 400 })
    }

    await connectDB()
    const { name, email, password } = parsed.data

    const existing = await User.findOne({ email: email.toLowerCase() })
    if (existing) {
      return NextResponse.json({ success: false, error: 'Email already registered' }, { status: 409 })
    }

    const hashedPassword = await bcrypt.hash(password, 12)
    const otp = generateOTP()
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000)

    // Try sending OTP email first
    let emailSent = false
    try {
      await sendOTPEmail(email, otp)
      emailSent = true
    } catch (emailErr: any) {
      console.error('Email send failed:', emailErr?.message || emailErr)
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      otp,
      otpExpiry,
      // Email verification is always required — never auto-verify.
      isVerified: false,
    })

    await UserSettings.create({ userId: user._id })

    // Verification is always required. If the email failed to send, the user
    // can request a new code via the "resend OTP" flow.
    return NextResponse.json({
      success: true,
      data: {
        email: user.email,
        message: emailSent
          ? 'Account created. Check email for OTP.'
          : "Account created, but we couldn't send the code. Tap resend to try again.",
        requireOTP: true,
        emailSent,
      },
    })
  } catch (error: unknown) {
    console.error('Signup error:', error)
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 })
  }
}
