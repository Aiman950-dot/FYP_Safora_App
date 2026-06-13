// Generates original royalty-free cinematic ambient drones (Interstellar-style)
// as 16-bit mono WAV files into public/audio/. Pure sine-additive synthesis — no deps.
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'audio')
const SR = 22050
const DUR = 120 // seconds per track

function writeWav(path, samples) {
  const n = samples.length
  const buf = Buffer.alloc(44 + n * 2)
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8)
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28)
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34)
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40)
  let o = 44
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    buf.writeInt16LE(Math.round(s * 32767), o); o += 2
  }
  writeFileSync(path, buf)
}

function synth({ freqs, pulse = false, shimmer = false }) {
  const n = DUR * SR
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / SR
    let s = 0
    for (const f of freqs) {
      s += Math.sin(2 * Math.PI * f * t)
      s += Math.sin(2 * Math.PI * (f * 1.0028) * t) // detuned layer → slow beating
    }
    s /= freqs.length * 2
    // slow breathing swell
    s *= 0.55 + 0.45 * Math.sin(2 * Math.PI * 0.045 * t)
    if (pulse) {
      // driving organ-style 8th-note gate (~3.2 Hz)
      const g = 0.5 + 0.5 * Math.sin(2 * Math.PI * 3.2 * t - Math.PI / 2)
      s *= 0.35 + 0.65 * Math.pow(g, 1.6)
    }
    if (shimmer) {
      const top = freqs[freqs.length - 1] * 2
      s += 0.07 * Math.sin(2 * Math.PI * top * t) * (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.12 * t))
    }
    out[i] = s * 0.3
  }
  // 2s fade in / out for seamless looping
  const fade = 2 * SR
  for (let i = 0; i < fade; i++) { const k = i / fade; out[i] *= k; out[n - 1 - i] *= k }
  return out
}

const tracks = [
  { file: 'endurance.wav',            freqs: [65.41, 98.0, 130.81] },              // C2 G2 C3 — warm hull drone
  { file: 'gargantua.wav',            freqs: [49.0, 65.41, 69.30] },               // G1 C2 Db2 — ominous beating
  { file: 'stay.wav',                 freqs: [130.81, 164.81, 196.0] },            // C3 E3 G3 — warm organ pad
  { file: 'cooper-station.wav',       freqs: [220.0, 261.63, 329.63], shimmer: true }, // A3 C4 E4 — airy shimmer
  { file: 'no-time-for-caution.wav',  freqs: [130.81, 196.0, 261.63], pulse: true },   // pulsing docking organ
]

for (const t of tracks) {
  process.stdout.write(`synth ${t.file} ... `)
  writeWav(join(OUT, t.file), synth(t))
  console.log('done')
}
console.log(`\n${tracks.length} ambient tracks written to ${OUT}`)
