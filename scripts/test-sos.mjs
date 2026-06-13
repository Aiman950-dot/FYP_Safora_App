// Standalone Twilio SOS smoke test — bypasses the app UI.
//
// Usage:
//   node scripts/test-sos.mjs                 # texts + calls the default verified number
//   node scripts/test-sos.mjs +923135808589   # override the destination number
//   node scripts/test-sos.mjs +92... sms       # only SMS
//   node scripts/test-sos.mjs +92... call      # only call
//
// Reads credentials straight from .env.local (same file the app uses).

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))

// --- minimal .env.local parser (no external deps) ---
function loadEnv() {
  const env = {}
  try {
    const raw = readFileSync(join(__dirname, '..', '.env.local'), 'utf8')
    for (const line of raw.split('\n')) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const eq = trimmed.indexOf('=')
      if (eq === -1) continue
      const key = trimmed.slice(0, eq).trim()
      const val = trimmed.slice(eq + 1).trim()
      env[key] = val
    }
  } catch (e) {
    console.error('Could not read .env.local:', e.message)
    process.exit(1)
  }
  return env
}

const env = loadEnv()
const sid = env.TWILIO_ACCOUNT_SID
const token = env.TWILIO_AUTH_TOKEN
const from = env.TWILIO_PHONE_NUMBER

if (!sid || !token || !from || sid === 'your-twilio-sid') {
  console.error('❌ Twilio is not configured in .env.local (SID / token / phone number missing).')
  process.exit(1)
}

const to = process.argv[2] || '+923135808589'
const mode = process.argv[3] || 'both' // 'sms' | 'call' | 'both'

const { default: twilio } = await import('twilio')
const client = twilio(sid, token)

console.log(`From: ${from}`)
console.log(`To:   ${to}`)
console.log(`Mode: ${mode}\n`)

if (mode === 'sms' || mode === 'both') {
  try {
    const msg = await client.messages.create({
      from,
      to,
      body: '🚨 SAFORA SOS TEST — this is a test alert. If you received this, SMS works.',
    })
    console.log(`✅ SMS queued. SID: ${msg.sid} (status: ${msg.status})`)
  } catch (e) {
    console.error(`❌ SMS failed: ${e.message}`)
    if (e.code) console.error(`   Twilio error code: ${e.code} → https://www.twilio.com/docs/api/errors/${e.code}`)
  }
}

if (mode === 'call' || mode === 'both') {
  try {
    const call = await client.calls.create({
      from,
      to,
      twiml:
        '<Response><Say voice="alice">This is a SAFORA test emergency call. If you hear this, voice calls work.</Say></Response>',
    })
    console.log(`✅ Call placed. SID: ${call.sid} (status: ${call.status})`)
  } catch (e) {
    console.error(`❌ Call failed: ${e.message}`)
    if (e.code) console.error(`   Twilio error code: ${e.code} → https://www.twilio.com/docs/api/errors/${e.code}`)
  }
}

console.log('\nCheck delivery in the Twilio Console → Monitor → Logs (Messages / Calls).')
