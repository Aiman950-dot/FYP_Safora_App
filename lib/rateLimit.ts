import { NextRequest } from 'next/server'

type Bucket = { count: number; resetAt: number }

// Process-local store. Used when no shared store (Upstash) is configured.
// Adequate for single-instance deployments only.
const store = new Map<string, Bucket>()

// Optional shared store for serverless / multi-instance deployments.
// Set UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN to enable.
const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN
const useUpstash = Boolean(UPSTASH_URL && UPSTASH_TOKEN)

function clientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for')
  if (fwd) return fwd.split(',')[0].trim()
  return req.headers.get('x-real-ip') || 'unknown'
}

export interface RateLimitResult {
  ok: boolean
  remaining: number
  resetAt: number
  retryAfterSec: number
}

function inMemory(key: string, max: number, windowMs: number): RateLimitResult {
  const now = Date.now()
  const bucket = store.get(key)

  if (!bucket || bucket.resetAt < now) {
    const fresh: Bucket = { count: 1, resetAt: now + windowMs }
    store.set(key, fresh)
    return { ok: true, remaining: max - 1, resetAt: fresh.resetAt, retryAfterSec: 0 }
  }

  bucket.count += 1
  if (bucket.count > max) {
    return {
      ok: false,
      remaining: 0,
      resetAt: bucket.resetAt,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    }
  }
  return {
    ok: true,
    remaining: Math.max(0, max - bucket.count),
    resetAt: bucket.resetAt,
    retryAfterSec: 0,
  }
}

// Fixed-window limiter backed by Upstash Redis (atomic INCR + PEXPIRE NX).
async function viaUpstash(key: string, max: number, windowMs: number): Promise<RateLimitResult> {
  const now = Date.now()
  const res = await fetch(`${UPSTASH_URL}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${UPSTASH_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([
      ['INCR', key],
      ['PEXPIRE', key, windowMs, 'NX'],
      ['PTTL', key],
    ]),
    // Don't let a slow store hang the request path.
    cache: 'no-store',
  })

  if (!res.ok) throw new Error(`Upstash error: ${res.status}`)
  const data: Array<{ result: number }> = await res.json()
  const count = data[0]?.result ?? 1
  const ttlMs = data[2]?.result ?? windowMs
  const resetAt = now + (ttlMs > 0 ? ttlMs : windowMs)

  if (count > max) {
    return {
      ok: false,
      remaining: 0,
      resetAt,
      retryAfterSec: Math.max(1, Math.ceil((resetAt - now) / 1000)),
    }
  }
  return { ok: true, remaining: Math.max(0, max - count), resetAt, retryAfterSec: 0 }
}

/**
 * Fixed-window rate limit keyed by (scope + identifier).
 * Uses Upstash Redis when configured, otherwise an in-memory store.
 * @param identifier - typically req IP or email
 * @param scope - logical bucket name (e.g. 'signup', 'sos')
 * @param max - max requests per window
 * @param windowMs - window length in ms
 */
export async function rateLimit(
  identifier: string,
  scope: string,
  max: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const key = `ratelimit:${scope}:${identifier}`
  if (useUpstash) {
    try {
      return await viaUpstash(key, max, windowMs)
    } catch (error) {
      // Fail open to the local store rather than blocking legitimate traffic.
      console.error('Rate limit (Upstash) failed, falling back to in-memory:', error)
    }
  }
  return inMemory(key, max, windowMs)
}

export async function rateLimitFromRequest(
  req: NextRequest,
  scope: string,
  max: number,
  windowMs: number,
  extraKey?: string,
): Promise<RateLimitResult> {
  const id = extraKey ? `${clientIp(req)}|${extraKey}` : clientIp(req)
  return rateLimit(id, scope, max, windowMs)
}

// Periodic cleanup so old in-memory buckets don't grow unbounded.
// Skip in edge runtimes where setInterval may not behave; harmless if it never fires.
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now()
    store.forEach((v, k) => {
      if (v.resetAt < now) store.delete(k)
    })
  }, 5 * 60 * 1000).unref?.()
}
