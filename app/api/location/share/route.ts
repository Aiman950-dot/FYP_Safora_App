import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { connectDB } from '@/lib/db'
import LocationShare from '@/lib/models/LocationShare'
import { requireAuth } from '@/lib/auth'

const DEFAULT_TTL_HOURS = 6

// Create or refresh an active share for the current user
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth()
    const body = await req.json().catch(() => ({}))
    const ttlHours = Math.min(Math.max(Number(body?.ttlHours) || DEFAULT_TTL_HOURS, 1), 24)

    await connectDB()

    // Deactivate any previous shares
    await LocationShare.updateMany({ userId: user.id, active: true }, { active: false })

    const token = crypto.randomBytes(16).toString('hex')
    const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000)

    const share = await LocationShare.create({
      userId: user.id,
      token,
      expiresAt,
      active: true,
    })

    return NextResponse.json({
      success: true,
      data: { token: share.token, expiresAt: share.expiresAt },
    }, { status: 201 })
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 })
  }
}

// Update the active share with the latest coordinates
export async function PUT(req: NextRequest) {
  try {
    const user = await requireAuth()
    const { lat, lng } = await req.json()

    if (typeof lat !== 'number' || typeof lng !== 'number') {
      return NextResponse.json({ success: false, error: 'lat and lng required' }, { status: 400 })
    }
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return NextResponse.json({ success: false, error: 'Invalid coordinates' }, { status: 400 })
    }

    await connectDB()
    const share = await LocationShare.findOneAndUpdate(
      { userId: user.id, active: true, expiresAt: { $gt: new Date() } },
      { lat, lng, lastUpdated: new Date() },
      { returnDocument: 'after' }
    )

    if (!share) {
      return NextResponse.json({ success: false, error: 'No active share' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: { lastUpdated: share.lastUpdated } })
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 })
  }
}

// Stop sharing
export async function DELETE() {
  try {
    const user = await requireAuth()
    await connectDB()
    await LocationShare.updateMany({ userId: user.id, active: true }, { active: false })
    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 })
  }
}
