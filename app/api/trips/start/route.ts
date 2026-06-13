import { NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import Trip from '@/lib/models/Trip'
import { requireAuth } from '@/lib/auth'

export async function POST() {
  try {
    const user = await requireAuth()
    await connectDB()

    // Check for existing active trip
    const activeTrip = await Trip.findOne({ userId: user.id, status: 'active' })
    if (activeTrip) {
      return NextResponse.json(
        { success: false, error: 'You already have an active trip. End it before starting a new one.', data: activeTrip },
        { status: 409 }
      )
    }

    const trip = await Trip.create({
      userId: user.id,
      startTime: new Date(),
      status: 'active',
    })

    return NextResponse.json({ success: true, data: trip }, { status: 201 })
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 })
  }
}
