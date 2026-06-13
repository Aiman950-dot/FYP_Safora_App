import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import LocationShare from '@/lib/models/LocationShare'

// Public endpoint — no auth. Returns the latest known location for a share token.
export async function GET(_req: NextRequest, { params }: { params: { token: string } }) {
  try {
    if (!params.token || params.token.length < 16) {
      return NextResponse.json({ success: false, error: 'Invalid token' }, { status: 400 })
    }

    await connectDB()
    const share = await LocationShare.findOne({
      token: params.token,
      active: true,
      expiresAt: { $gt: new Date() },
    }).populate('userId', 'name')

    if (!share) {
      return NextResponse.json({ success: false, error: 'Share not found or expired' }, { status: 404 })
    }

    const sharerName = (share.userId as any)?.name || 'A SAFORA user'

    return NextResponse.json({
      success: true,
      data: {
        sharerName,
        lat: share.lat,
        lng: share.lng,
        lastUpdated: share.lastUpdated,
        expiresAt: share.expiresAt,
      },
    })
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 })
  }
}
