import { NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import EmergencyContact from '@/lib/models/EmergencyContact'
import Trip from '@/lib/models/Trip'
import TripEvent from '@/lib/models/TripEvent'
import { requireAuth } from '@/lib/auth'
import { sendSMS, makeCall } from '@/lib/twilio'
import { rateLimit } from '@/lib/rateLimit'
import { normalizePhone } from '@/lib/phone'

export async function POST() {
  try {
    const user = await requireAuth()
    // 5 SOS triggers per user per 5 minutes — prevents accidental/abusive spam to contacts.
    // Real emergencies: user can re-trigger immediately if they cancel; this catches loops.
    const rl = await rateLimit(user.id, 'sos', 5, 5 * 60 * 1000)
    if (!rl.ok) {
      return NextResponse.json(
        { success: false, error: 'Too many SOS triggers in a short window.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } },
      )
    }
    await connectDB()

    const contacts = await EmergencyContact.find({ userId: user.id }).sort({ priority: -1 })

    if (contacts.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'No emergency contacts configured. Add at least one contact before triggering SOS.',
          code: 'NO_CONTACTS',
        },
        { status: 400 },
      )
    }

    // Find active trip
    const activeTrip = await Trip.findOne({ userId: user.id, status: 'active' })

    // Log event if trip is active
    if (activeTrip) {
      await TripEvent.create({
        tripId: activeTrip._id,
        userId: user.id,
        type: 'manual_sos',
        severity: 'critical',
        message: 'SOS triggered by user',
      })
    }

    const results: { contact: string; sms: boolean; call: boolean }[] = []

    for (const contact of contacts) {
      let smsResult = false
      let callResult = false
      const phone = normalizePhone(contact.phone)

      if (contact.alertSms) {
        smsResult = await sendSMS({
          to: phone,
          body: `🚨 SAFORA SOS ALERT! ${user.name} has triggered an emergency alert. Please check on them immediately.`,
        })
      }

      if (contact.priority >= 1) {
        callResult = await makeCall({
          to: phone,
          message: `Emergency alert from SAFORA app. Your contact ${user.name} needs help immediately. Please call them back or check on them.`,
        })
      }

      results.push({ contact: contact.name, sms: smsResult, call: callResult })
    }

    return NextResponse.json({
      success: true,
      data: {
        message: 'SOS triggered',
        contactsNotified: results.length,
        results,
      },
    })
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Emergency trigger error:', error)
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 })
  }
}
