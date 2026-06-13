import { NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import User from '@/lib/models/User'
import UserSettings from '@/lib/models/UserSettings'
import Trip from '@/lib/models/Trip'
import TripEvent from '@/lib/models/TripEvent'
import EmergencyContact from '@/lib/models/EmergencyContact'
import ChatMessage from '@/lib/models/ChatMessage'
import LocationShare from '@/lib/models/LocationShare'

// Permanently delete the authenticated user and all of their data.
export async function DELETE() {
  try {
    const user = await requireAuth()
    await connectDB()

    await Promise.all([
      Trip.deleteMany({ userId: user.id }),
      TripEvent.deleteMany({ userId: user.id }),
      EmergencyContact.deleteMany({ userId: user.id }),
      ChatMessage.deleteMany({ userId: user.id }),
      LocationShare.deleteMany({ userId: user.id }),
      UserSettings.deleteOne({ userId: user.id }),
    ])
    await User.deleteOne({ _id: user.id })

    return NextResponse.json({ success: true, data: { message: 'Account deleted' } })
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Account deletion error:', error)
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 })
  }
}
