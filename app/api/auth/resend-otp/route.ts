import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import User from '@/lib/models/User'
import { sendOTPEmail, generateOTP } from '@/lib/email'
import { rateLimitFromRequest } from '@/lib/rateLimit'

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json()
    if (!email) {
      return NextResponse.json({ success: false, error: 'Email required' }, { status: 400 })
    }
    // 3 resends per email per 10 minutes
    const rl = await rateLimitFromRequest(req, 'resend-otp', 3, 10 * 60 * 1000, String(email).toLowerCase())
    if (!rl.ok) {
      return NextResponse.json(
        { success: false, error: 'Please wait before requesting another OTP.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } },
      )
    }

    await connectDB()
    const user = await User.findOne({ email: email.toLowerCase() })
    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 })
    }

    if (user.isVerified) {
      return NextResponse.json({ success: false, error: 'Already verified' }, { status: 400 })
    }

    const otp = generateOTP()
    user.otp = otp
    user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000)
    await user.save()

    let emailSent = false
    try {
      await sendOTPEmail(email, otp)
      emailSent = true
    } catch (emailErr) {
      console.error('Email send failed:', emailErr)
    }

    return NextResponse.json({
      success: true,
      data: {
        message: emailSent ? 'OTP resent to your email' : 'Enter the OTP shown below',
        ...(!emailSent && { otp }),
      },
    })
  } catch (error) {
    console.error('Resend OTP error:', error)
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 })
  }
}
