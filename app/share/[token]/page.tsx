'use client'

import { useEffect, useState } from 'react'
import { MapPin, Clock, AlertCircle, Loader2 } from 'lucide-react'

type ShareData = {
  sharerName: string
  lat: number | null
  lng: number | null
  lastUpdated: string | null
  expiresAt: string
}

export default function PublicLocationSharePage({ params }: { params: { token: string } }) {
  const [data, setData] = useState<ShareData | null>(null)
  const [error, setError] = useState<string>('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    const load = async () => {
      try {
        const res = await fetch(`/api/location/share/${params.token}`, { cache: 'no-store' })
        const json = await res.json()
        if (!alive) return
        if (json.success) {
          setData(json.data)
          setError('')
        } else {
          setError(json.error || 'Unable to load location')
        }
      } catch {
        if (alive) setError('Network error')
      } finally {
        if (alive) setLoading(false)
      }
    }
    load()
    const interval = setInterval(load, 15000)
    return () => { alive = false; clearInterval(interval) }
  }, [params.token])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-safora-50">
        <Loader2 className="animate-spin text-safora-600" size={32} />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-safora-50 p-6 text-center">
        <AlertCircle size={40} className="text-emergency mb-3" />
        <h1 className="text-xl font-bold text-safora-800 mb-1">Location unavailable</h1>
        <p className="text-safora-500 text-sm">{error || 'This share link has expired or is invalid.'}</p>
      </div>
    )
  }

  const hasFix = data.lat !== null && data.lng !== null
  const lastUpdatedLabel = data.lastUpdated
    ? new Date(data.lastUpdated).toLocaleTimeString()
    : 'No fix yet'

  const osmEmbed = hasFix
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${data.lng! - 0.005}%2C${data.lat! - 0.005}%2C${data.lng! + 0.005}%2C${data.lat! + 0.005}&layer=mapnik&marker=${data.lat}%2C${data.lng}`
    : null

  const directLink = hasFix
    ? `https://www.openstreetmap.org/?mlat=${data.lat}&mlon=${data.lng}#map=16/${data.lat}/${data.lng}`
    : null

  return (
    <div className="min-h-screen bg-safora-50 flex flex-col">
      <header className="bg-safora-700 text-white px-5 py-4">
        <h1 className="text-lg font-bold">SAFORA Live Location</h1>
        <p className="text-white/70 text-sm">{data.sharerName} is sharing their location with you</p>
      </header>

      <div className="flex-1 p-4 space-y-4">
        <div className="bg-white rounded-2xl shadow-sm border border-safora-100 overflow-hidden">
          {osmEmbed ? (
            <iframe
              title="Live location map"
              src={osmEmbed}
              className="w-full h-80 border-0"
            />
          ) : (
            <div className="h-80 flex flex-col items-center justify-center text-safora-400">
              <MapPin size={36} />
              <p className="mt-2 text-sm">Waiting for first GPS fix…</p>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-safora-100 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm text-safora-700">
            <Clock size={16} className="text-safora-500" />
            <span>Last update: <strong>{lastUpdatedLabel}</strong></span>
          </div>
          {hasFix && (
            <p className="text-xs text-safora-400 font-mono">
              {data.lat!.toFixed(5)}, {data.lng!.toFixed(5)}
            </p>
          )}
          <p className="text-xs text-safora-400">
            Expires: {new Date(data.expiresAt).toLocaleString()}
          </p>
          {directLink && (
            <a
              href={directLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-2 text-sm font-semibold text-safora-700 hover:underline"
            >
              Open in OpenStreetMap →
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
