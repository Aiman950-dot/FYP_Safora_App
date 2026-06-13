'use client'

import { useState, useEffect, useRef, useCallback } from 'react'

interface GeoState {
  speed: number        // km/h
  distance: number     // km (total since tracking started)
  topSpeed: number     // km/h
  avgSpeed: number     // km/h
  lat: number | null
  lng: number | null
  accuracy: number | null
  active: boolean
  error: string | null
}

// Haversine formula — distance between two GPS points in km
function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371 // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2)
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function useGeolocation(enabled: boolean = false) {
  const [state, setState] = useState<GeoState>({
    speed: 0,
    distance: 0,
    topSpeed: 0,
    avgSpeed: 0,
    lat: null,
    lng: null,
    accuracy: null,
    active: false,
    error: null,
  })

  const prevPos = useRef<{ lat: number; lng: number; time: number } | null>(null)
  const totalDistance = useRef(0)
  const speedSamples = useRef<number[]>([])
  const watchId = useRef<number | null>(null)
  const simTick = useRef(0)
  // Demo mode — synthesizes a driving speed curve so speed/crash features can be
  // exercised on devices without real GPS movement (e.g. a desktop browser).
  const [simulate, setSimulate] = useState(false)

  const reset = useCallback(() => {
    totalDistance.current = 0
    speedSamples.current = []
    prevPos.current = null
    simTick.current = 0
    setState(s => ({ ...s, distance: 0, topSpeed: 0, avgSpeed: 0, speed: 0 }))
  }, [])

  useEffect(() => {
    if (!enabled) {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current)
        watchId.current = null
      }
      setState(s => ({ ...s, active: false }))
      return
    }

    // Simulation: drive a realistic speed curve once per second.
    if (simulate) {
      const id = setInterval(() => {
        simTick.current += 1
        const t = simTick.current
        const spd = Math.max(0, Math.round(60 + 25 * Math.sin(t / 15) + 8 * Math.sin(t / 3)))
        totalDistance.current += spd / 3600 // km travelled in 1s
        speedSamples.current.push(spd)
        const avg = Math.round(speedSamples.current.reduce((a, b) => a + b, 0) / speedSamples.current.length)
        setState(prev => ({
          speed: spd,
          distance: Math.round(totalDistance.current * 10) / 10,
          topSpeed: Math.max(prev.topSpeed, spd),
          avgSpeed: avg,
          lat: prev.lat ?? 24.8607,
          lng: prev.lng ?? 67.0011,
          accuracy: 5,
          active: true,
          error: null,
        }))
      }, 1000)
      return () => clearInterval(id)
    }

    if (!navigator.geolocation) {
      setState(s => ({ ...s, error: 'Geolocation not supported', active: false }))
      return
    }

    watchId.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, speed: gpsSpeed, accuracy } = position.coords
        const now = Date.now()

        let currentSpeed = 0

        // Use GPS speed if available (m/s → km/h)
        if (gpsSpeed !== null && gpsSpeed >= 0) {
          currentSpeed = Math.round(gpsSpeed * 3.6)
        }

        // Calculate distance from previous position
        if (prevPos.current) {
          const dist = haversine(
            prevPos.current.lat, prevPos.current.lng,
            latitude, longitude
          )

          // Filter out GPS jitter: only count if moved more than accuracy threshold
          // and less than unreasonable jump (500m in one update)
          const minDist = Math.max(0.005, (accuracy || 10) / 1000) // at least 5m
          if (dist > minDist && dist < 0.5) {
            totalDistance.current += dist

            // If GPS speed not available, calculate from distance/time
            if (gpsSpeed === null || gpsSpeed < 0) {
              const timeDiff = (now - prevPos.current.time) / 1000 // seconds
              if (timeDiff > 0) {
                currentSpeed = Math.round((dist / timeDiff) * 3600)
              }
            }
          }
        }

        prevPos.current = { lat: latitude, lng: longitude, time: now }

        // Track speed samples for average
        if (currentSpeed > 0) {
          speedSamples.current.push(currentSpeed)
        }

        const avgSpd = speedSamples.current.length > 0
          ? Math.round(speedSamples.current.reduce((a, b) => a + b, 0) / speedSamples.current.length)
          : 0

        setState(prev => ({
          speed: currentSpeed,
          distance: Math.round(totalDistance.current * 10) / 10,
          topSpeed: Math.max(prev.topSpeed, currentSpeed),
          avgSpeed: avgSpd,
          lat: latitude,
          lng: longitude,
          accuracy: accuracy,
          active: true,
          error: null,
        }))
      },
      (err) => {
        setState(s => ({ ...s, error: err.message, active: false }))
      },
      {
        enableHighAccuracy: true,
        maximumAge: 2000,
        timeout: 10000,
      }
    )

    return () => {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current)
        watchId.current = null
      }
    }
  }, [enabled, simulate])

  return { ...state, reset, simulate, setSimulate }
}
