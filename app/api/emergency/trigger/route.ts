import { NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import EmergencyContact from '@/lib/models/EmergencyContact'
import UserSettings from '@/lib/models/UserSettings'
import Trip from '@/lib/models/Trip'
import TripEvent from '@/lib/models/TripEvent'
import { requireAuth } from '@/lib/auth'
import { sendSMS, makeCall } from '@/lib/twilio'
import { rateLimit } from '@/lib/rateLimit'
import { normalizePhone } from '@/lib/phone'

export async function POST(req: Request) {
  try {
    const user = await requireAuth()
    // Explicit user-initiated call/alert (e.g. the "Emergency Call" screen) overrides
    // the background toggles — tapping "call" is an unambiguous request to call.
    let forceCall = false
    let forceAlert = false
    try {
      const body = await req.json()
      forceCall = body?.forceCall === true
      forceAlert = body?.forceAlert === true
    } catch { /* no/invalid body — treat as a plain SOS trigger */ }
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

    // Honour the user's master toggles. Missing settings = schema defaults
    // (emergencyAlert on, emergencyCall off).
    const settings = await UserSettings.findOne({ userId: user.id })
    const alertEnabled = forceAlert || (settings?.emergencyAlert ?? true)
    const callEnabled = forceCall || (settings?.emergencyCall ?? false)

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

      // SMS: master "Emergency Alert" toggle AND the per-contact opt-in.
      if (alertEnabled && contact.alertSms) {
        smsResult = await sendSMS({
          to: phone,
          body: `🚨 SAFORA SOS ALERT! ${user.name} has triggered an emergency alert. Please check on them immediately.`,
        })
      }

      // Voice call: gated solely on the master "Emergency Call" toggle.
      if (callEnabled) {
        callResult = await makeCall({
          to: phone,
          message: `Emergency alert from SAFORA app. Your contact ${user.name} needs help immediately. Please call them back or check on them.`,
        })
      }

      results.push({ contact: contact.name, sms: smsResult, call: callResult })
    }

    const contactsNotified = results.filter((r) => r.sms || r.call).length

    return NextResponse.json({
      success: true,
      data: {
        message:
          contactsNotified > 0
            ? 'SOS triggered'
            : 'SOS recorded, but no contacts were notified — enable Emergency Alert or Emergency Call in settings.',
        contactsNotified,
        channels: { alert: alertEnabled, call: callEnabled },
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
