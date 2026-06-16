'use client'

import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import 'leaflet/dist/leaflet.css'
import {
  ArrowLeft, Shield, Zap, Coffee, MapPin, Navigation, Share2,
  HelpCircle, Info, Globe, Lock, Eye, EyeOff, CheckCircle2,
  Send, Bot, Phone, Star, Clock, Car, Fuel, MapPinned, User,
  ChevronRight, ChevronDown, ExternalLink, MessageCircle, FileText,
  AlertTriangle, TrendingUp, Route, Calendar, Volume2, Loader2,
  Settings, CircleStop
} from 'lucide-react'
import { Logo, LogoIcon } from '@/components/Logo'
import { BottomNav } from '@/components/BottomNav'
import type { IEmergencyContact, IUserSettings } from '@/types'

type Nav = (s: string) => void

const pageAnim = {}

/* ============================================================
   1. ONBOARDING (3 slides)
============================================================ */
export function OnboardingScreen({ nav }: { nav: Nav }) {
  const [slide, setSlide] = useState(0)

  const slides = [
    {
      icon: <Shield size={52} className="text-white" />,
      bg: 'from-safora-600 to-safora-800',
      title: 'Real-Time Monitoring',
      desc: 'Our AI watches your driving patterns, facial expressions, and mood to keep you safe on every journey.',
    },
    {
      icon: <AlertTriangle size={52} className="text-white" />,
      bg: 'from-amber-500 to-orange-600',
      title: 'Smart Alerts',
      desc: 'Get instant drowsiness warnings, speed alerts, and rest stop suggestions before danger strikes.',
    },
    {
      icon: <Phone size={52} className="text-white" />,
      bg: 'from-emerald-500 to-teal-600',
      title: 'Emergency Response',
      desc: 'Automatic crash detection and one-tap SOS calls to your emergency contacts when you need help most.',
    },
  ]

  return (
    <motion.div {...pageAnim} className="flex-1 bg-safora-screen flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-8">
        <button onClick={() => nav('welcome')} className="self-end text-safora-400 text-sm mb-8 hover:text-safora-600 transition-colors">
          Skip
        </button>
        <motion.div
          key={slide}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring' }}
          className={`w-28 h-28 rounded-3xl bg-gradient-to-br ${slides[slide].bg} flex items-center justify-center mb-10 shadow-xl`}
        >
          {slides[slide].icon}
        </motion.div>
        <motion.div key={`text-${slide}`} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="text-center mb-12">
          <h2 className="text-2xl font-bold text-safora-800 mb-3" style={{ fontFamily: 'Poppins, sans-serif' }}>
            {slides[slide].title}
          </h2>
          <p className="text-safora-500 text-sm leading-relaxed">{slides[slide].desc}</p>
        </motion.div>
        <div className="flex gap-2 mb-8">
          {slides.map((_, i) => (
            <div key={i} className={`h-2 rounded-full transition-all duration-500 ${i === slide ? 'w-8 bg-safora-600' : 'w-2 bg-safora-200'}`} />
          ))}
        </div>
        <div className="w-full space-y-3">
          {slide < 2 ? (
            <button className="btn-primary" onClick={() => setSlide(s => s + 1)}>Next</button>
          ) : (
            <button className="btn-primary" onClick={() => nav('welcome')}>Get Started</button>
          )}
          {slide > 0 && (
            <button className="btn-secondary" onClick={() => setSlide(s => s - 1)}>Back</button>
          )}
        </div>
      </div>
    </motion.div>
  )
}

/* ============================================================
   2. OTP VERIFICATION — wired to real API
============================================================ */
export function OTPScreen({ nav, email, onVerify, onResend, error, loading }: { nav: Nav; email?: string; onVerify?: (otp: string) => Promise<boolean>; onResend?: () => Promise<boolean>; error?: string; loading?: boolean }) {
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [timer, setTimer] = useState(30)
  const [verified, setVerified] = useState(false)
  const [otpError, setOtpError] = useState('')
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    if (timer > 0 && !verified) {
      const t = setTimeout(() => setTimer(s => s - 1), 1000)
      return () => clearTimeout(t)
    }
  }, [timer, verified])

  const handleChange = (index: number, value: string) => {
    if (value.length > 1) return
    const newOtp = [...otp]
    newOtp[index] = value
    setOtp(newOtp)
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  const handleVerify = async () => {
    if (otp.some(d => d === '')) {
      setOtpError('Please enter the complete 6-digit code')
      return
    }
    setOtpError('')
    const otpStr = otp.join('')

    if (onVerify) {
      const success = await onVerify(otpStr)
      if (success) {
        setVerified(true)
        setTimeout(() => nav('location-permission'), 1500)
      } else {
        setOtpError(error || 'Invalid OTP. Please try again.')
      }
    } else {
      setVerified(true)
      setTimeout(() => nav('location-permission'), 1500)
    }
  }

  const handleResend = async () => {
    if (onResend) {
      await onResend()
    }
    setTimer(30)
  }

  return (
    <motion.div {...pageAnim} className="flex-1 bg-safora-screen flex flex-col">
      <div className="flex-1 flex flex-col px-8 pt-6">
        <button onClick={() => nav('signup')} className="flex items-center gap-1 text-safora-500 text-sm mb-6 hover:text-safora-700 transition-colors w-fit">
          <ArrowLeft size={16} /> Back
        </button>

        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-safora-500 to-safora-700 flex items-center justify-center shadow-xl">
            <MessageCircle size={36} className="text-white" />
          </div>
        </div>

        <h2 className="text-2xl font-bold text-safora-800 mb-2 text-center" style={{ fontFamily: 'Poppins, sans-serif' }}>
          Verify Your Email
        </h2>
        <p className="text-safora-500 text-sm text-center mb-8">
          We sent a 6-digit code to<br /><span className="font-semibold text-safora-700">{email || 'your email'}</span>
        </p>

        {!verified ? (
          <>
            <div className="flex justify-center gap-3 mb-6">
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => { inputRefs.current[i] = el }}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  className="w-12 h-14 text-center text-xl font-bold rounded-xl border-2 border-safora-200 bg-white text-safora-800 focus:border-safora-500 focus:ring-2 focus:ring-safora-200 outline-none transition-all"
                />
              ))}
            </div>

            {(otpError || error) && (
              <p className="text-center text-emergency text-xs mb-3 font-medium">{otpError || error}</p>
            )}

            <button className="btn-primary mb-4 flex items-center justify-center gap-2" onClick={handleVerify} disabled={loading}>
              {loading ? <Loader2 size={18} className="animate-spin" /> : null} Verify
            </button>

            <p className="text-center text-safora-400 text-sm">
              {timer > 0 ? (
                <>Resend code in <span className="font-semibold text-safora-600">{timer}s</span></>
              ) : (
                <button onClick={handleResend} className="text-safora-600 font-semibold hover:underline">Resend Code</button>
              )}
            </p>
          </>
        ) : (
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center">
            <div className="w-20 h-20 rounded-full bg-accent/10 flex items-center justify-center mb-4">
              <CheckCircle2 size={44} className="text-accent" />
            </div>
            <h3 className="text-xl font-bold text-safora-800 mb-1">Verified!</h3>
            <p className="text-safora-500 text-sm">Redirecting...</p>
          </motion.div>
        )}
      </div>
    </motion.div>
  )
}

/* ============================================================
   3. TRIP SUMMARY — wired to real trip data
============================================================ */
export function TripSummaryScreen({ nav, trips }: { nav: Nav; trips?: any[] }) {
  const lastTrip = trips?.filter(t => t.status === 'completed')[0]

  // Calculate safety score from trip data if not already set
  const calcScore = lastTrip ? (() => {
    let score = 100
    if (lastTrip.topSpeed > 120) score -= 20
    else if (lastTrip.topSpeed > 80) score -= Math.round((lastTrip.topSpeed - 80) * 0.3)
    return Math.max(0, Math.min(100, lastTrip.safetyScore > 0 ? lastTrip.safetyScore : score))
  })() : 0
  const safetyScore = lastTrip ? calcScore : 0
  const distance = lastTrip?.distance ?? 0
  const topSpeed = lastTrip?.topSpeed ?? 0
  const avgSpeed = lastTrip?.avgSpeed ?? 0
  const duration = lastTrip?.endTime && lastTrip?.startTime
    ? Math.round((new Date(lastTrip.endTime).getTime() - new Date(lastTrip.startTime).getTime()) / 60000)
    : 0

  return (
    <motion.div {...pageAnim} className="flex-1 bg-safora-screen flex flex-col relative">
      <div className="flex-1 flex flex-col px-6 pt-6 pb-24 overflow-y-auto">
        <button onClick={() => nav('dashboard')} className="flex items-center gap-1 text-safora-500 text-sm mb-4 hover:text-safora-700 transition-colors w-fit">
          <ArrowLeft size={16} /> Dashboard
        </button>

        <h2 className="text-xl font-bold text-safora-800 mb-5" style={{ fontFamily: 'Poppins, sans-serif' }}>Trip Summary</h2>

        {!lastTrip ? (
          <div className="flex flex-col items-center py-12">
            <Route size={48} className="text-safora-300 mb-4" />
            <p className="text-safora-400 text-sm">No completed trips yet</p>
            <p className="text-safora-300 text-xs">Start a trip from the dashboard</p>
          </div>
        ) : (
          <>
            {/* Score circle */}
            <div className="flex justify-center mb-6">
              <div className="relative w-36 h-36">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="#E8F4F8" strokeWidth="8" />
                  <circle cx="50" cy="50" r="42" fill="none" stroke={safetyScore >= 80 ? '#2EC4B6' : safetyScore >= 60 ? '#F4A261' : '#E63946'} strokeWidth="8"
                    strokeDasharray={264} strokeDashoffset={264 * (1 - safetyScore / 100)} strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-bold text-safora-800">{safetyScore}</span>
                  <span className="text-safora-400 text-xs">Safety Score</span>
                </div>
              </div>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-2 gap-3 mb-5">
              {[
                { label: 'Distance', value: `${distance} km`, icon: Route, color: 'text-blue-500', bg: 'bg-blue-50' },
                { label: 'Duration', value: `${duration} min`, icon: Clock, color: 'text-purple-500', bg: 'bg-purple-50' },
                { label: 'Top Speed', value: `${topSpeed} km/h`, icon: Zap, color: 'text-amber-500', bg: 'bg-amber-50' },
                { label: 'Avg Speed', value: `${avgSpeed} km/h`, icon: TrendingUp, color: 'text-green-500', bg: 'bg-green-50' },
              ].map((stat) => (
                <div key={stat.label} className="bg-white rounded-xl p-3.5 border border-safora-100 shadow-sm">
                  <div className={`w-8 h-8 rounded-lg ${stat.bg} flex items-center justify-center mb-2`}>
                    <stat.icon size={16} className={stat.color} />
                  </div>
                  <p className="text-xs text-safora-400">{stat.label}</p>
                  <p className="text-lg font-bold text-safora-800">{stat.value}</p>
                </div>
              ))}
            </div>

            {/* Mood */}
            <div className="p-4 bg-white rounded-xl border border-safora-100 shadow-sm">
              <p className="text-xs text-safora-400 mb-1">Overall Mood</p>
              <p className="text-sm font-semibold text-safora-800">{lastTrip.mood || 'Alert'}</p>
            </div>
          </>
        )}
      </div>
      <BottomNav active="dashboard" onNavigate={(s) => nav(s)} />
    </motion.div>
  )
}

/* ============================================================
   4. AI CHAT — wired to real chat API
============================================================ */
export function AIChatScreen({ nav }: { nav: Nav }) {
  const [messages, setMessages] = useState<{ role: string; text: string }[]>([])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  // Load chat history
  useEffect(() => {
    const loadMessages = async () => {
      try {
        const res = await fetch('/api/chat')
        const data = await res.json()
        if (data.success && data.data?.length > 0) {
          setMessages(data.data.map((m: any) => ({ role: m.role, text: m.text })))
        } else {
          setMessages([
            { role: 'bot', text: "Hi! I'm Alex, your driving safety assistant. How can I help you today?" },
          ])
        }
      } catch {
        setMessages([
          { role: 'bot', text: "Hi! I'm Alex, your driving safety assistant. How can I help you today?" },
        ])
      }
      setLoaded(true)
    }
    loadMessages()
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  const clearHistory = async () => {
    if (!confirm('Clear all chat history? This cannot be undone.')) return
    try {
      await fetch('/api/chat', { method: 'DELETE' })
    } catch { /* silent */ }
    setMessages([
      { role: 'bot', text: "Hi! I'm Alex, your driving safety assistant. How can I help you today?" },
    ])
  }

  const sendMessage = async () => {
    if (!input.trim()) return
    const text = input.trim()
    setMessages(prev => [...prev, { role: 'user', text }])
    setInput('')
    setIsTyping(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })
      const data = await res.json()
      setIsTyping(false)
      if (data.success && data.data?.botMessage) {
        setMessages(prev => [...prev, { role: 'bot', text: data.data.botMessage.text }])
      }
    } catch {
      setIsTyping(false)
      setMessages(prev => [...prev, { role: 'bot', text: "Sorry, I couldn't process that. Please try again." }])
    }
  }

  return (
    <motion.div {...pageAnim} className="flex-1 bg-safora-screen flex flex-col relative">
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="px-6 pt-6 pb-3 border-b border-safora-100">
          <div className="flex items-center gap-3">
            <button onClick={() => nav('dashboard')} className="text-safora-500 hover:text-safora-700 transition-colors">
              <ArrowLeft size={20} />
            </button>
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-safora-400 to-safora-600 flex items-center justify-center">
              <Bot size={20} className="text-white" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-safora-800">Alex - AI Assistant</p>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-green-400" />
                <span className="text-[10px] text-safora-400">Active</span>
              </div>
            </div>
            <button
              onClick={clearHistory}
              className="text-[11px] font-medium text-safora-500 hover:text-emergency transition-colors px-2 py-1 rounded-md hover:bg-red-50"
              aria-label="Clear chat history"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3 pb-20">
          {!loaded ? (
            <div className="flex justify-center py-8"><Loader2 className="animate-spin text-safora-400" size={24} /></div>
          ) : (
            messages.map((msg, i) => (
              <motion.div key={i} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.03 }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm ${msg.role === 'user'
                    ? 'bg-safora-600 text-white rounded-br-sm'
                    : 'bg-white border border-safora-100 text-safora-800 rounded-bl-sm shadow-sm'
                  }`}>
                  {msg.text}
                </div>
              </motion.div>
            ))
          )}
          {isTyping && (
            <motion.div initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="flex justify-start">
              <div className="max-w-[80%] px-4 py-3 rounded-2xl text-sm bg-white border border-safora-100 text-safora-400 rounded-bl-sm shadow-sm flex items-center gap-1">
                <span className="animate-bounce" style={{ animationDelay: '0ms' }}>.</span>
                <span className="animate-bounce" style={{ animationDelay: '150ms' }}>.</span>
                <span className="animate-bounce" style={{ animationDelay: '300ms' }}>.</span>
                <span className="ml-1 text-xs">Alex is typing</span>
              </div>
            </motion.div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="absolute bottom-0 left-0 right-0 px-4 pb-6 pt-3 bg-gradient-to-t from-white via-white to-transparent">
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Ask Alex anything..."
              className="flex-1 px-4 py-3 bg-safora-50 border border-safora-200 rounded-2xl text-sm text-safora-800 outline-none focus:border-safora-500 focus:ring-2 focus:ring-safora-100 transition-all"
            />
            <button onClick={sendMessage} disabled={isTyping} className="w-12 h-12 rounded-2xl bg-safora-600 flex items-center justify-center hover:bg-safora-700 active:scale-95 transition-all shadow-md disabled:opacity-50">
              <Send size={18} className="text-white" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

/* ============================================================
   5. SPEED ALERT
============================================================ */
export function SpeedAlertScreen({ nav, currentSpeed = 0, speedLimit = 80 }: { nav: Nav; currentSpeed?: number; speedLimit?: number }) {
  const overBy = Math.max(0, currentSpeed - speedLimit)

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
      className="flex-1 flex flex-col items-center"
      style={{ background: 'linear-gradient(180deg, #7C2D12 0%, #DC2626 50%, #F87171 100%)' }}>
      <div className="flex-1 flex flex-col items-center justify-center px-8">
        <button onClick={() => nav('dashboard')} className="absolute top-6 left-6 flex items-center gap-1 text-white/50 text-sm hover:text-white/80 transition-colors z-10">
          <ArrowLeft size={16} /> Dashboard
        </button>
        <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 1, repeat: Infinity }}
          className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center mb-6 backdrop-blur-sm">
          <Zap size={48} className="text-white" />
        </motion.div>
        <h2 className="text-3xl font-bold text-white mb-2 text-center" style={{ fontFamily: 'Poppins, sans-serif' }}>SLOW DOWN!</h2>
        <p className="text-white/70 text-lg mb-2">Current Speed</p>
        <p className="text-6xl font-bold text-white mb-1" style={{ fontFamily: 'Poppins, sans-serif' }}>{currentSpeed}</p>
        <p className="text-white/60 text-sm mb-6">km/h</p>
        <div className="bg-white/15 backdrop-blur rounded-2xl p-4 mb-8 w-full border border-white/10">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-white/60 text-xs">Speed Limit</p>
              <p className="text-white text-xl font-bold">{speedLimit} km/h</p>
            </div>
            <div>
              <p className="text-white/60 text-xs">Over by</p>
              <p className="text-red-200 text-xl font-bold">+{overBy} km/h</p>
            </div>
          </div>
        </div>
        <button className="btn-primary !bg-white !text-red-600 !shadow-xl" onClick={() => nav('dashboard')}>
          I&apos;ll Slow Down
        </button>
      </div>
    </motion.div>
  )
}

/* ============================================================
   6. REST STOP SUGGESTION
============================================================ */
interface NearbyStop {
  name: string
  distance: string
  time: string
  type: string
  lat: number
  lon: number
}

function haversineDist(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function getStopType(tags: Record<string, string>): string {
  if (tags.amenity === 'fuel') return 'Fuel Station'
  if (tags.amenity === 'cafe') return 'Cafe'
  if (tags.amenity === 'restaurant') return 'Restaurant'
  if (tags.amenity === 'fast_food') return 'Fast Food'
  if (tags.highway === 'rest_area' || tags.highway === 'services') return 'Rest Area'
  if (tags.amenity === 'parking') return 'Parking'
  if (tags.shop === 'convenience') return 'Shop'
  return tags.amenity || tags.shop || 'Rest Stop'
}

export function RestStopScreen({ nav }: { nav: Nav }) {
  const [stops, setStops] = useState<NearbyStop[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [permissionDenied, setPermissionDenied] = useState(false)
  const [userLat, setUserLat] = useState<number | null>(null)
  const [userLon, setUserLon] = useState<number | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!navigator.geolocation) {
      setError('Geolocation not supported')
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')
    setPermissionDenied(false)

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        setUserLat(latitude)
        setUserLon(longitude)

        try {
          // Search within 10km radius for fuel, cafes, restaurants, rest areas
          const radius = 10000
          const query = `[out:json][timeout:10];(
            node["amenity"="fuel"](around:${radius},${latitude},${longitude});
            node["amenity"="cafe"](around:${radius},${latitude},${longitude});
            node["amenity"="restaurant"](around:${radius},${latitude},${longitude});
            node["amenity"="fast_food"](around:${radius},${latitude},${longitude});
            node["highway"="rest_area"](around:${radius},${latitude},${longitude});
            node["highway"="services"](around:${radius},${latitude},${longitude});
          );out body 30;`

          const res = await fetch('https://overpass-api.de/api/interpreter', {
            method: 'POST',
            body: `data=${encodeURIComponent(query)}`,
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          })
          const data = await res.json()

          const results: NearbyStop[] = data.elements
            .filter((el: any) => el.tags?.name)
            .map((el: any) => {
              const dist = haversineDist(latitude, longitude, el.lat, el.lon)
              const driveMin = Math.max(1, Math.round(dist / 0.6)) // ~36 km/h avg city speed
              return {
                name: el.tags.name,
                distance: dist < 1 ? `${Math.round(dist * 1000)} m` : `${Math.round(dist * 10) / 10} km`,
                time: `${driveMin} min`,
                type: getStopType(el.tags),
                lat: el.lat,
                lon: el.lon,
              }
            })
            .sort((a: NearbyStop, b: NearbyStop) => parseFloat(a.distance) - parseFloat(b.distance))
            .slice(0, 15)

          setStops(results)
        } catch {
          setError('Could not fetch nearby stops')
        }
        setLoading(false)
      },
      (err) => {
        // PERMISSION_DENIED = 1, POSITION_UNAVAILABLE = 2, TIMEOUT = 3
        if (err.code === 1) {
          setPermissionDenied(true)
          setError('Location permission denied. Tap Retry after enabling location for this site.')
        } else if (err.code === 3) {
          setError('Could not get a GPS fix in time. Tap Retry.')
        } else {
          setError('Location unavailable. Tap Retry.')
        }
        setLoading(false)
      },
      // High-accuracy can be slow / unreliable on iOS Simulator; coarser is fine
      // for a 10 km Overpass search and gets a fix faster.
      { enableHighAccuracy: false, timeout: 30000, maximumAge: 60000 }
    )
  }, [reloadKey])

  const retry = () => setReloadKey(k => k + 1)

  const handleNavigate = (stop: NearbyStop) => {
    // Build origin segment only when we actually have a fix; otherwise the
    // mapping app will use the device's current location.
    const hasOrigin = typeof userLat === 'number' && typeof userLon === 'number'

    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''
    const isIOS = /iPad|iPhone|iPod/.test(ua) ||
      (ua.includes('Macintosh') && typeof (navigator as any).maxTouchPoints === 'number' && (navigator as any).maxTouchPoints > 1)

    let url: string
    if (isIOS) {
      // Apple Maps universal link — opens Maps app on iOS, web elsewhere
      const params = new URLSearchParams({ daddr: `${stop.lat},${stop.lon}`, dirflg: 'd' })
      if (hasOrigin) params.set('saddr', `${userLat},${userLon}`)
      url = `https://maps.apple.com/?${params.toString()}`
    } else {
      const params = new URLSearchParams({
        api: '1',
        destination: `${stop.lat},${stop.lon}`,
        travelmode: 'driving',
      })
      if (hasOrigin) params.set('origin', `${userLat},${userLon}`)
      url = `https://www.google.com/maps/dir/?${params.toString()}`
    }

    // Same-tab navigation so iOS Safari can hand off to the Maps app.
    // Falls back gracefully to a new tab if the browser blocks the assignment.
    try {
      window.location.assign(url)
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer')
    }
  }

  return (
    <motion.div {...pageAnim} className="flex-1 bg-safora-screen flex flex-col relative">
      <div className="flex-1 flex flex-col px-6 pt-6 pb-24 overflow-y-auto">
        <button onClick={() => nav('dashboard')} className="flex items-center gap-1 text-safora-500 text-sm mb-4 hover:text-safora-700 transition-colors w-fit">
          <ArrowLeft size={16} /> Dashboard
        </button>
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
            <Coffee size={20} className="text-amber-500" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-safora-800" style={{ fontFamily: 'Poppins, sans-serif' }}>Take a Break</h2>
            <p className="text-safora-400 text-xs">Nearby stops within 10 km</p>
          </div>
        </div>
        <div className="w-full h-40 rounded-2xl bg-gradient-to-br from-safora-100 to-safora-200 mb-5 flex items-center justify-center border border-safora-200 relative overflow-hidden">
          <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 30% 50%, #1A8FA6 1px, transparent 1px), radial-gradient(circle at 70% 30%, #1A8FA6 1px, transparent 1px)', backgroundSize: '30px 30px' }} />
          <div className="flex flex-col items-center z-10">
            <MapPinned size={32} className="text-safora-500 mb-1" />
            <p className="text-safora-500 text-xs font-medium">
              {loading ? 'Finding nearby stops...' : `${stops.length} stops found`}
            </p>
          </div>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-10">
            <Loader2 size={24} className="animate-spin text-safora-500" />
            <span className="ml-2 text-safora-400 text-sm">Searching nearby...</span>
          </div>
        )}

        {error && (
          <div className="p-4 bg-red-50 rounded-xl border border-red-100 text-center">
            <p className="text-red-500 text-sm mb-3">{error}</p>
            <button
              onClick={retry}
              className="px-4 py-2 bg-safora-600 text-white text-xs rounded-lg font-semibold hover:bg-safora-700 active:scale-95 transition-all"
            >
              Retry
            </button>
            {permissionDenied && (
              <p className="mt-3 text-[11px] text-safora-500 leading-relaxed">
                On iOS Safari: tap <strong>aA</strong> in the address bar →
                <strong> Website Settings</strong> → set <strong>Location</strong> to <em>Allow</em>, then Retry.
              </p>
            )}
          </div>
        )}

        {!loading && !error && stops.length === 0 && (
          <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 text-center">
            <p className="text-amber-600 text-sm">No rest stops found within 10 km</p>
          </div>
        )}

        <div className="space-y-3">
          {stops.map((stop, i) => (
            <motion.div key={i} initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.05 }}
              className="p-4 bg-white rounded-xl border border-safora-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 mr-2">
                  <p className="text-sm font-semibold text-safora-800">{stop.name}</p>
                  <p className="text-xs text-safora-400">{stop.type}</p>
                </div>
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-safora-50 shrink-0">
                  <Fuel size={10} className="text-safora-500" />
                  <span className="text-xs font-medium text-safora-600">{stop.type.split(' ')[0]}</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex gap-3">
                  <span className="text-xs text-safora-500 flex items-center gap-1"><MapPin size={12} />{stop.distance}</span>
                  <span className="text-xs text-safora-500 flex items-center gap-1"><Clock size={12} />{stop.time}</span>
                </div>
                <button onClick={() => handleNavigate(stop)} className="px-3 py-1.5 bg-safora-600 text-white text-xs rounded-lg font-medium hover:bg-safora-700 active:scale-95 transition-all flex items-center gap-1">
                  <Navigation size={10} /> Navigate
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
      <BottomNav active="dashboard" onNavigate={(s) => nav(s)} />
    </motion.div>
  )
}

/* ============================================================
   7. CRASH / ACCIDENT DETECTION — wired to emergency API
============================================================ */
export function CrashDetectionScreen({ nav, onTriggerSOS, impactG = 0, activeTripId }: { nav: Nav; onTriggerSOS?: () => void; impactG?: number; activeTripId?: string }) {
  const [countdown, setCountdown] = useState(15)
  const firedRef = useRef(false)

  // Persist a 'crash' TripEvent once on mount if we have an active trip
  useEffect(() => {
    if (!activeTripId) return
    fetch(`/api/trips/${activeTripId}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'crash',
        severity: 'critical',
        message: `Impact detected: ${impactG.toFixed(1)}G`,
        data: { impactG },
      }),
    }).catch(() => { /* silent */ })
  }, [activeTripId, impactG])

  useEffect(() => {
    if (countdown > 0) {
      const t = setTimeout(() => setCountdown(c => c - 1), 1000)
      return () => clearTimeout(t)
    }
    // Auto-fire SOS exactly once when countdown hits 0
    if (firedRef.current) return
    firedRef.current = true
    if (onTriggerSOS) onTriggerSOS()
    nav('no-response')
  }, [countdown]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="flex-1 flex flex-col items-center"
      style={{ background: 'linear-gradient(180deg, #7C2D12 0%, #991B1B 40%, #DC2626 100%)' }}>
      <div className="flex-1 flex flex-col items-center justify-center px-8">
        <button onClick={() => nav('dashboard')} className="absolute top-6 left-6 flex items-center gap-1 text-white/50 text-sm hover:text-white/80 transition-colors z-10">
          <ArrowLeft size={16} /> Dashboard
        </button>
        <motion.div animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 0.8, repeat: Infinity }}
          className="w-28 h-28 rounded-full bg-white/15 flex items-center justify-center mb-6 relative">
          <Car size={52} className="text-white" />
          <div className="absolute inset-[-8px] rounded-full border-2 border-white/20 animate-ping" style={{ animationDuration: '1.5s' }} />
        </motion.div>
        <h2 className="text-2xl font-bold text-white mb-2 text-center" style={{ fontFamily: 'Poppins, sans-serif' }}>Crash Detected!</h2>
        <p className="text-white/60 text-sm mb-2 text-center">An impact has been detected.<br />Are you okay?</p>
        {impactG > 0 && (
          <p className="text-red-200 text-xs mb-4 font-mono">Impact force: {impactG.toFixed(1)}G</p>
        )}
        <div className="relative w-20 h-20 mb-4">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
            <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="6" />
            <circle cx="50" cy="50" r="42" fill="none" stroke="white" strokeWidth="6"
              strokeDasharray={264} strokeDashoffset={264 * (1 - countdown / 15)} strokeLinecap="round" className="transition-all duration-1000" />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-3xl font-bold text-white">{countdown}</span>
          </div>
        </div>
        <p className="text-white/50 text-xs mb-8">Emergency services will be contacted<br />automatically if no response</p>
        <div className="w-full space-y-3">
          <button className="btn-primary !bg-white !text-red-600 !shadow-xl font-bold" onClick={() => nav('dashboard')}>
            I&apos;m Okay
          </button>
          <button className="w-full py-3.5 bg-white/15 border border-white/20 text-white rounded-2xl font-semibold text-sm hover:bg-white/25 transition-colors" onClick={() => nav('emergency-call')}>
            Call Emergency Now
          </button>
        </div>
      </div>
    </motion.div>
  )
}

// Crash detection hook — uses DeviceMotionEvent accelerometer
export function useCrashDetection(enabled: boolean, onCrashDetected: (impactG: number) => void) {
  const lastAccel = useRef({ x: 0, y: 0, z: 0 })
  const highGCount = useRef(0)

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return

    // Guard for browsers/contexts that don't expose DeviceMotionEvent at all
    // (some Android Chrome configs, desktop, insecure origins on certain builds).
    // `typeof <bare identifier>` is the only safe way to test an undeclared global.
    if (typeof DeviceMotionEvent === 'undefined') return

    const IMPACT_THRESHOLD = 3.0 // G-force threshold for potential crash
    const CONSECUTIVE_REQUIRED = 2  // Need 2 consecutive high-G readings

    const handleMotion = (event: DeviceMotionEvent) => {
      const accel = event.accelerationIncludingGravity
      if (!accel || accel.x === null || accel.y === null || accel.z === null) return

      const x = accel.x || 0
      const y = accel.y || 0
      const z = accel.z || 0

      // Calculate delta acceleration (jerk)
      const dx = x - lastAccel.current.x
      const dy = y - lastAccel.current.y
      const dz = z - lastAccel.current.z

      lastAccel.current = { x, y, z }

      // Total G-force of the jerk
      const gForce = Math.sqrt(dx * dx + dy * dy + dz * dz) / 9.81

      if (gForce > IMPACT_THRESHOLD) {
        highGCount.current++
        if (highGCount.current >= CONSECUTIVE_REQUIRED) {
          onCrashDetected(gForce)
          highGCount.current = 0
        }
      } else {
        highGCount.current = 0
      }
    }

    // Request permission on iOS 13+ (only iOS Safari has requestPermission).
    const DME = DeviceMotionEvent as any
    if (typeof DME.requestPermission === 'function') {
      DME.requestPermission()
        .then((state: string) => {
          if (state === 'granted') {
            window.addEventListener('devicemotion', handleMotion)
          }
        })
        .catch(() => { /* permission flow rejected; nothing to do */ })
    } else {
      window.addEventListener('devicemotion', handleMotion)
    }

    return () => {
      window.removeEventListener('devicemotion', handleMotion)
    }
  }, [enabled, onCrashDetected])
}

/* ============================================================
   8. LIVE LOCATION SHARING — wired to contacts API
============================================================ */
export function LiveLocationScreen({ nav, contacts }: { nav: Nav; contacts?: IEmergencyContact[] }) {
  const [sharing, setSharing] = useState(true)
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null)
  const [address, setAddress] = useState('Getting location...')
  const [shareToken, setShareToken] = useState<string | null>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<any>(null)
  const markerRef = useRef<any>(null)

  // Live Leaflet map (OpenStreetMap tiles — free, no API key)
  useEffect(() => {
    if (!location || !mapContainerRef.current) return
    let cancelled = false
    ;(async () => {
      const L = (await import('leaflet')).default
      if (cancelled || !mapContainerRef.current) return
      if (!mapRef.current) {
        mapRef.current = L.map(mapContainerRef.current, {
          center: [location.lat, location.lng],
          zoom: 16,
          zoomControl: false,
          attributionControl: false,
        })
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(mapRef.current)
        const pulseIcon = L.divIcon({
          className: '',
          html: '<div style="position:relative;width:22px;height:22px"><span style="position:absolute;inset:0;border-radius:9999px;background:#1A8FA6;opacity:0.35;animation:pulse 1.6s ease-in-out infinite"></span><span style="position:absolute;top:5px;left:5px;width:12px;height:12px;border-radius:9999px;background:#0F6E82;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.4)"></span></div>',
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        })
        markerRef.current = L.marker([location.lat, location.lng], { icon: pulseIcon }).addTo(mapRef.current)
        // ensure tiles render after the container has its final size
        setTimeout(() => mapRef.current?.invalidateSize(), 200)
      } else {
        markerRef.current?.setLatLng([location.lat, location.lng])
        mapRef.current.setView([location.lat, location.lng], mapRef.current.getZoom())
      }
    })()
    return () => { cancelled = true }
  }, [location])

  // Tear down the map on unmount
  useEffect(() => () => { mapRef.current?.remove(); mapRef.current = null }, [])

  // Mint a share token when sharing is enabled, deactivate when off
  useEffect(() => {
    if (!sharing) {
      setShareToken(null)
      fetch('/api/location/share', { method: 'DELETE' }).catch(() => { /* silent */ })
      return
    }
    let alive = true
    fetch('/api/location/share', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ttlHours: 6 }),
    })
      .then(r => r.json())
      .then(j => { if (alive && j.success) setShareToken(j.data.token) })
      .catch(() => { /* silent */ })
    return () => { alive = false }
  }, [sharing])

  // Get real GPS location and stream to share endpoint
  useEffect(() => {
    if (!navigator.geolocation) {
      setAddress('Geolocation not supported')
      return
    }
    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        setLocation({ lat: latitude, lng: longitude })
        // Reverse geocode using OpenStreetMap Nominatim (free)
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&zoom=16`)
          const data = await res.json()
          const parts = []
          if (data.address?.road) parts.push(data.address.road)
          if (data.address?.suburb || data.address?.neighbourhood) parts.push(data.address.suburb || data.address.neighbourhood)
          if (data.address?.city || data.address?.town) parts.push(data.address.city || data.address.town)
          setAddress(parts.length > 0 ? parts.join(', ') : data.display_name?.split(',').slice(0, 3).join(',') || 'Location found')
        } catch {
          setAddress(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`)
        }
        // Send location to active-trip endpoint and to the share endpoint
        if (sharing) {
          try {
            await Promise.all([
              fetch('/api/location', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ lat: latitude, lng: longitude }),
              }),
              fetch('/api/location/share', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ lat: latitude, lng: longitude }),
              }),
            ])
          } catch { /* silent */ }
        }
      },
      () => setAddress('Location permission denied'),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    )
    return () => navigator.geolocation.clearWatch(watchId)
  }, [sharing])

  const displayContacts = contacts && contacts.length > 0
    ? contacts.map(c => ({ name: c.name, sharing: c.shareLocation }))
    : []

  const handleToggleSharing = async () => {
    setSharing(!sharing)
    try {
      await fetch('/api/location', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locationSharing: !sharing }),
      })
    } catch { /* silent */ }
  }

  const handleShareLink = () => {
    // Prefer the live SAFORA share link (auto-updating) when available
    const shareUrl = shareToken
      ? `${window.location.origin}/share/${shareToken}`
      : location
        ? `https://www.google.com/maps?q=${location.lat},${location.lng}`
        : null
    if (!shareUrl) return
    if (navigator.share) {
      navigator.share({ title: 'My Live Location - SAFORA', url: shareUrl })
    } else {
      navigator.clipboard.writeText(shareUrl)
      alert('Location link copied!')
    }
  }

  return (
    <motion.div {...pageAnim} className="flex-1 bg-safora-screen flex flex-col relative">
      <div className="flex-1 flex flex-col px-6 pt-6 pb-24 overflow-y-auto">
        <button onClick={() => nav('dashboard')} className="flex items-center gap-1 text-safora-500 text-sm mb-4 hover:text-safora-700 transition-colors w-fit">
          <ArrowLeft size={16} /> Dashboard
        </button>
        <h2 className="text-xl font-bold text-safora-800 mb-5" style={{ fontFamily: 'Poppins, sans-serif' }}>Live Location</h2>
        {/* Live map (Leaflet + OpenStreetMap) */}
        <div className="relative w-full h-56 rounded-2xl overflow-hidden mb-3 border border-safora-200 shadow-sm">
          <div ref={mapContainerRef} className="absolute inset-0 z-0" />
          {!location && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-gradient-to-br from-safora-100 to-safora-200">
              <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 50% 50%, #1A8FA6 1px, transparent 1px)', backgroundSize: '25px 25px' }} />
              <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 2, repeat: Infinity }} className="z-10">
                <Navigation size={36} className="text-safora-600" />
              </motion.div>
              <p className="text-safora-600 text-xs font-medium mt-2 z-10">Locating you…</p>
              <p className="text-safora-400 text-[10px] z-10">{address}</p>
            </div>
          )}
          {location && (
            <div className="absolute left-3 bottom-3 z-10 px-3 py-1.5 rounded-xl bg-white/90 backdrop-blur border border-safora-100 shadow-sm max-w-[85%]">
              <p className="text-safora-700 text-[11px] font-medium truncate flex items-center gap-1"><MapPin size={11} className="text-safora-500 shrink-0" /> {address}</p>
            </div>
          )}
        </div>

        {/* Prominent share-link button */}
        <button onClick={handleShareLink} disabled={!location}
          className="w-full mb-5 flex items-center justify-center gap-2 py-3 rounded-xl bg-safora-600 text-white text-sm font-semibold shadow-sm hover:bg-safora-700 active:scale-[0.99] transition disabled:opacity-50">
          <Share2 size={16} /> Share Live Location Link
        </button>
        <div className="flex items-center justify-between p-4 bg-white rounded-xl border border-safora-100 shadow-sm mb-4">
          <div className="flex items-center gap-3">
            <Share2 size={18} className="text-safora-600" />
            <div>
              <p className="text-sm font-medium text-safora-800">Share Location</p>
              <p className="text-xs text-safora-400">With emergency contacts</p>
            </div>
          </div>
          <button className={`toggle-track ${sharing ? 'active' : ''}`} onClick={handleToggleSharing}>
            <div className="toggle-thumb" />
          </button>
        </div>
        <h3 className="text-sm font-semibold text-safora-700 mb-3">Sharing With</h3>
        {displayContacts.length === 0 && (
          <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 mb-3">
            <p className="text-amber-600 text-xs text-center">No emergency contacts added yet. Add contacts from Settings.</p>
          </div>
        )}
        <div className="space-y-2.5">
          {displayContacts.map((c, i) => (
            <div key={i} className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-safora-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-safora-100 flex items-center justify-center text-sm">
                  {c.name[0]}
                </div>
                <span className="text-sm font-medium text-safora-800">{c.name}</span>
              </div>
              <div className={`px-2.5 py-1 rounded-full text-xs font-medium ${c.sharing && sharing ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                {c.sharing && sharing ? 'Active' : 'Off'}
              </div>
            </div>
          ))}
        </div>
      </div>
      <BottomNav active="dashboard" onNavigate={(s) => nav(s)} />
    </motion.div>
  )
}

/* ============================================================
   9. HELP & SUPPORT
============================================================ */
export function HelpScreen({ nav, lang = 'en' }: { nav: Nav; lang?: string }) {
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  const faqs = [
    { q: 'How does drowsiness detection work?', a: 'SAFORA uses your phone camera to monitor your facial expressions and eye movements. When signs of fatigue are detected, it sends an immediate alert.' },
    { q: 'How do emergency contacts work?', a: 'You can add up to 5 emergency contacts. When a crash is detected or you trigger SOS, they receive an automatic call and your live location.' },
    { q: 'Does SAFORA work offline?', a: 'Core features like drowsiness detection and speed monitoring work offline. Emergency calls and location sharing require an internet connection.' },
    { q: 'How accurate is crash detection?', a: 'SAFORA uses accelerometer and GPS data to detect sudden impacts with 95% accuracy. You always get a countdown to cancel false alarms.' },
  ]

  return (
    <motion.div {...pageAnim} className="flex-1 bg-safora-screen flex flex-col relative">
      <div className="flex-1 flex flex-col px-6 pt-6 pb-24 overflow-y-auto">
        <button onClick={() => nav('settings')} className="flex items-center gap-1 text-safora-500 text-sm mb-6 hover:text-safora-700 transition-colors w-fit">
          <ArrowLeft size={16} /> Settings
        </button>
        <h2 className="text-xl font-bold text-safora-800 mb-5" style={{ fontFamily: 'Poppins, sans-serif' }}>Help & Support</h2>
        <div className="bg-gradient-to-r from-safora-700 to-safora-500 rounded-2xl p-4 mb-5">
          <p className="text-white font-semibold text-sm mb-1">Need Help?</p>
          <p className="text-white/60 text-xs mb-3">Our support team is available 24/7</p>
          <div className="flex gap-2">
            <button onClick={() => nav('ai-chat')} className="flex-1 py-2.5 bg-white/20 rounded-xl text-white text-xs font-medium flex items-center justify-center gap-1.5 hover:bg-white/30 transition-colors">
              <MessageCircle size={14} /> Live Chat
            </button>
            <button onClick={() => window.open('tel:+921234567890')} className="flex-1 py-2.5 bg-white/20 rounded-xl text-white text-xs font-medium flex items-center justify-center gap-1.5 hover:bg-white/30 transition-colors">
              <Phone size={14} /> Call Us
            </button>
          </div>
        </div>
        <h3 className="text-sm font-semibold text-safora-700 mb-3">Frequently Asked Questions</h3>
        <div className="space-y-2.5">
          {faqs.map((faq, i) => (
            <motion.div key={i} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.06 }}
              className="bg-white rounded-xl border border-safora-100 overflow-hidden">
              <button onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full flex items-center justify-between p-4 text-left">
                <span className="text-sm font-medium text-safora-800 pr-2">{faq.q}</span>
                <ChevronDown size={16} className={`text-safora-400 transition-transform flex-shrink-0 ${openFaq === i ? 'rotate-180' : ''}`} />
              </button>
              {openFaq === i && (
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} className="px-4 pb-4">
                  <p className="text-xs text-safora-500 leading-relaxed">{faq.a}</p>
                </motion.div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
      <BottomNav active="settings" onNavigate={(s) => nav(s)} />
    </motion.div>
  )
}

/* ============================================================
   10. ABOUT APP
============================================================ */
export function AboutScreen({ nav, lang = 'en' }: { nav: Nav; lang?: string }) {
  return (
    <motion.div {...pageAnim} className="flex-1 bg-safora-screen flex flex-col relative">
      <div className="flex-1 flex flex-col px-6 pt-6 pb-24 overflow-y-auto">
        <button onClick={() => nav('settings')} className="flex items-center gap-1 text-safora-500 text-sm mb-6 hover:text-safora-700 transition-colors w-fit">
          <ArrowLeft size={16} /> Settings
        </button>
        <div className="flex flex-col items-center mb-8">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-safora-100 to-safora-200 flex items-center justify-center mb-4 shadow-lg border border-safora-200">
            <LogoIcon size={70} variant="dark" />
          </div>
          <Logo size="md" variant="dark" />
          <p className="text-safora-400 text-xs mt-1">Version 1.0.0</p>
        </div>
        <p className="text-safora-500 text-sm text-center mb-8 leading-relaxed">
          SAFORA is an AI-powered road safety companion that monitors your driving, detects drowsiness, and ensures your safety on every journey.
        </p>
        <div className="space-y-2.5">
          {[
            { label: 'Privacy Policy', icon: FileText, action: () => nav('privacy-policy') },
            { label: 'Terms of Service', icon: FileText, action: () => nav('terms-of-service') },
            { label: 'Open Source Licenses', icon: ExternalLink, action: () => window.open('https://github.com/search?q=safora&type=repositories', '_blank') },
            { label: 'Rate This App', icon: Star, action: () => { if (typeof window !== 'undefined') { try { (window as any).open('market://details?id=com.safora.app', '_blank') } catch { alert('Thank you for wanting to rate SAFORA!') } } } },
          ].map((item, i) => (
            <button key={i} onClick={item.action} className="w-full flex items-center gap-4 p-4 bg-white rounded-xl border border-safora-100 shadow-sm hover:shadow-md transition-shadow">
              <item.icon size={18} className="text-safora-500" />
              <span className="flex-1 text-left text-sm font-medium text-safora-800">{item.label}</span>
              <ChevronRight size={16} className="text-safora-300" />
            </button>
          ))}
        </div>
      </div>
      <BottomNav active="settings" onNavigate={(s) => nav(s)} />
    </motion.div>
  )
}

/* ============================================================
   11. CHANGE PASSWORD — wired to real API
============================================================ */
export function ChangePasswordScreen({ nav }: { nav: Nav }) {
  const [show, setShow] = useState({ old: false, new1: false, new2: false })
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')

  const handleSubmit = async () => {
    setError('')
    if (newPw !== confirmPw) {
      setError('New passwords do not match')
      return
    }
    if (newPw.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/user/change-password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      })
      const data = await res.json()
      if (data.success) {
        setSaved(true)
      } else {
        setError(data.error || 'Failed to change password')
      }
    } catch {
      setError('Network error')
    }
    setLoading(false)
  }

  return (
    <motion.div {...pageAnim} className="flex-1 bg-safora-screen flex flex-col">
      <div className="flex-1 flex flex-col px-8 pt-6">
        <button onClick={() => nav('settings')} className="flex items-center gap-1 text-safora-500 text-sm mb-6 hover:text-safora-700 transition-colors w-fit">
          <ArrowLeft size={16} /> Settings
        </button>
        <h2 className="text-xl font-bold text-safora-800 mb-6" style={{ fontFamily: 'Poppins, sans-serif' }}>Change Password</h2>

        {!saved ? (
          <div className="space-y-4">
            {error && <p className="text-emergency text-xs font-medium text-center bg-red-50 py-2 rounded-lg">{error}</p>}
            <div>
              <label className="text-xs font-medium text-safora-500 mb-1.5 block">Current Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-safora-400" size={18} />
                <input type={show.old ? 'text' : 'password'} placeholder="Enter current password" className="safora-input" value={currentPw} onChange={e => setCurrentPw(e.target.value)} />
                <button onClick={() => setShow({ ...show, old: !show.old })} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-safora-400">
                  {show.old ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-safora-500 mb-1.5 block">New Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-safora-400" size={18} />
                <input type={show.new1 ? 'text' : 'password'} placeholder="Enter new password" className="safora-input" value={newPw} onChange={e => setNewPw(e.target.value)} />
                <button onClick={() => setShow({ ...show, new1: !show.new1 })} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-safora-400">
                  {show.new1 ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-safora-500 mb-1.5 block">Confirm New Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-safora-400" size={18} />
                <input type={show.new2 ? 'text' : 'password'} placeholder="Confirm new password" className="safora-input" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} />
                <button onClick={() => setShow({ ...show, new2: !show.new2 })} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-safora-400">
                  {show.new2 ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <button className="btn-primary mt-2 flex items-center justify-center gap-2" onClick={handleSubmit} disabled={loading}>
              {loading ? <Loader2 size={18} className="animate-spin" /> : null} Update Password
            </button>
          </div>
        ) : (
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center mt-10">
            <div className="w-20 h-20 rounded-full bg-accent/10 flex items-center justify-center mb-4">
              <CheckCircle2 size={44} className="text-accent" />
            </div>
            <h3 className="text-xl font-bold text-safora-800 mb-2">Password Updated!</h3>
            <p className="text-safora-500 text-sm mb-6">Your password has been changed successfully</p>
            <button className="btn-primary" onClick={() => nav('settings')}>Back to Settings</button>
          </motion.div>
        )}
      </div>
    </motion.div>
  )
}

/* ============================================================
   12. LANGUAGE SELECTION — wired to settings API
============================================================ */
export function LanguageScreen({ nav, settings, onSave }: { nav: Nav; settings?: IUserSettings | null; onSave?: (data: Partial<IUserSettings>) => Promise<any> }) {
  const [selected, setSelected] = useState(settings?.language || 'en')

  const languages = [
    { code: 'en', name: 'English', native: 'English', flag: '🇬🇧' },
    { code: 'ur', name: 'Urdu', native: 'اردو', flag: '🇵🇰' },
    { code: 'ar', name: 'Arabic', native: 'العربية', flag: '🇸🇦' },
    { code: 'hi', name: 'Hindi', native: 'हिन्दी', flag: '🇮🇳' },
    { code: 'zh', name: 'Chinese', native: '中文', flag: '🇨🇳' },
    { code: 'es', name: 'Spanish', native: 'Español', flag: '🇪🇸' },
  ]

  const handleSave = async () => {
    if (onSave) {
      await onSave({ language: selected })
    }
    // Persist for layout to read on next render and apply RTL
    if (typeof document !== 'undefined') {
      document.cookie = `safora_lang=${selected}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`
    }
    // Reload to re-render <html dir> from server
    if (typeof window !== 'undefined') {
      window.location.reload()
      return
    }
    nav('settings')
  }

  return (
    <motion.div {...pageAnim} className="flex-1 bg-safora-screen flex flex-col relative">
      <div className="flex-1 flex flex-col px-6 pt-6 pb-24 overflow-y-auto">
        <button onClick={() => nav('settings')} className="flex items-center gap-1 text-safora-500 text-sm mb-6 hover:text-safora-700 transition-colors w-fit">
          <ArrowLeft size={16} /> Settings
        </button>
        <div className="flex items-center gap-3 mb-6">
          <Globe size={22} className="text-safora-600" />
          <h2 className="text-xl font-bold text-safora-800" style={{ fontFamily: 'Poppins, sans-serif' }}>Language</h2>
        </div>
        <div className="space-y-2.5">
          {languages.map((lang, i) => (
            <motion.button key={lang.code} initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.06 }}
              onClick={() => setSelected(lang.code)}
              className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all ${selected === lang.code
                  ? 'bg-safora-50 border-safora-500 shadow-sm'
                  : 'bg-white border-safora-100 hover:border-safora-200'
                }`}>
              <span className="text-2xl">{lang.flag}</span>
              <div className="flex-1 text-left">
                <p className="text-sm font-medium text-safora-800">{lang.name}</p>
                <p className="text-xs text-safora-400">{lang.native}</p>
              </div>
              {selected === lang.code && (
                <CheckCircle2 size={20} className="text-safora-600" />
              )}
            </motion.button>
          ))}
        </div>
        <button className="btn-primary mt-6" onClick={handleSave}>Save Language</button>
      </div>
      <BottomNav active="settings" onNavigate={(s) => nav(s)} />
    </motion.div>
  )
}

/* ============================================================
   13. HIGH SPEED ALERT (Critical - 150+ km/h)
============================================================ */
export function HighSpeedAlertScreen({ nav, currentSpeed = 0, speedLimit = 80, onTriggerSOS }: { nav: Nav; currentSpeed?: number; speedLimit?: number; onTriggerSOS?: () => void }) {
  const [countdown, setCountdown] = useState(5)
  const overBy = Math.max(0, currentSpeed - speedLimit)
  const riskLevel = currentSpeed > 150 ? 'CRITICAL' : currentSpeed > 120 ? 'HIGH' : 'WARNING'

  useEffect(() => {
    if (countdown > 0) {
      const t = setTimeout(() => setCountdown(c => c - 1), 1000)
      return () => clearTimeout(t)
    } else if (onTriggerSOS) {
      onTriggerSOS()
    }
  }, [countdown]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="flex-1 flex flex-col items-center"
      style={{ background: 'linear-gradient(180deg, #450A0A 0%, #7F1D1D 30%, #DC2626 70%, #EF4444 100%)' }}>
      <div className="flex-1 flex flex-col items-center justify-center px-8">
        <button onClick={() => nav('dashboard')} className="absolute top-6 left-6 flex items-center gap-1 text-white/50 text-sm hover:text-white/80 transition-colors z-10">
          <ArrowLeft size={16} /> Dashboard
        </button>
        <motion.div animate={{ scale: [1, 1.2, 1], opacity: [1, 0.7, 1] }} transition={{ duration: 0.6, repeat: Infinity }}
          className="w-28 h-28 rounded-full bg-white/20 flex items-center justify-center mb-4 backdrop-blur-sm border-4 border-white/30">
          <AlertTriangle size={56} className="text-white" />
        </motion.div>
        <motion.h2 animate={{ opacity: [1, 0.5, 1] }} transition={{ duration: 0.8, repeat: Infinity }}
          className="text-4xl font-black text-white mb-2 text-center tracking-wide" style={{ fontFamily: 'Poppins, sans-serif' }}>
          DANGER!
        </motion.h2>
        <p className="text-white/80 text-base font-semibold mb-2">Extremely High Speed</p>
        <p className="text-7xl font-black text-white mb-0" style={{ fontFamily: 'Poppins, sans-serif' }}>{currentSpeed}</p>
        <p className="text-white/50 text-sm mb-6">km/h</p>
        <div className="w-full grid grid-cols-3 gap-2 mb-6">
          <div className="bg-white/10 backdrop-blur rounded-xl p-3 text-center border border-white/10">
            <p className="text-white/50 text-[10px]">Speed Limit</p>
            <p className="text-white text-lg font-bold">{speedLimit}</p>
          </div>
          <div className="bg-white/10 backdrop-blur rounded-xl p-3 text-center border border-white/10">
            <p className="text-white/50 text-[10px]">Over By</p>
            <p className="text-red-200 text-lg font-bold">+{overBy}</p>
          </div>
          <div className="bg-white/10 backdrop-blur rounded-xl p-3 text-center border border-white/10">
            <p className="text-white/50 text-[10px]">Risk Level</p>
            <p className="text-red-300 text-lg font-bold">{riskLevel}</p>
          </div>
        </div>
        <div className="bg-white/10 backdrop-blur rounded-2xl p-4 w-full mb-6 border border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-red-500/30 flex items-center justify-center">
              <Phone size={18} className="text-white" />
            </div>
            <div className="flex-1">
              <p className="text-white text-xs font-semibold">Emergency contacts will be notified</p>
              <p className="text-white/40 text-[10px]">in {countdown} seconds if speed not reduced</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center">
              <span className="text-white text-lg font-bold">{countdown}</span>
            </div>
          </div>
        </div>
        <button className="btn-primary !bg-white !text-red-700 !shadow-xl !font-black !text-lg" onClick={() => nav('dashboard')}>
          I&apos;ll Slow Down Now
        </button>
      </div>
    </motion.div>
  )
}

/* ============================================================
   14. ADD EMERGENCY CONTACT — wired to real API
============================================================ */
export function AddContactScreen({ nav, editingContact, onSave, loading }: { nav: Nav; editingContact?: IEmergencyContact | null; onSave?: (data: Partial<IEmergencyContact>) => Promise<void>; loading?: boolean }) {
  const [saved, setSaved] = useState(false)
  const [name, setName] = useState(editingContact?.name || '')
  const [phone, setPhone] = useState(editingContact?.phone || '')
  const [relationship, setRelationship] = useState(editingContact?.relationship || '')
  const [priority, setPriority] = useState(editingContact?.priority || 0)
  const [alertSms, setAlertSms] = useState(editingContact?.alertSms ?? true)
  const [shareLoc, setShareLoc] = useState(editingContact?.shareLocation ?? true)
  const [phoneError, setPhoneError] = useState('')

  useEffect(() => {
    if (editingContact) {
      setName(editingContact.name || '')
      setPhone(editingContact.phone || '')
      setRelationship(editingContact.relationship || '')
      setPriority(editingContact.priority || 0)
      setAlertSms(editingContact.alertSms ?? true)
      setShareLoc(editingContact.shareLocation ?? true)
    } else {
      setName('')
      setPhone('')
      setRelationship('')
      setPriority(0)
      setAlertSms(true)
      setShareLoc(true)
    }
  }, [editingContact])

  const handleSave = async () => {
    if (!name.trim()) return
    // Validate phone: 9–13 digits once non-digits are stripped (local or international)
    const digits = phone.replace(/\D/g, '').replace(/^0+/, '')
    if (digits.length < 9 || digits.length > 13) {
      setPhoneError('Enter a valid phone number (e.g. 3XX XXXXXXX)')
      return
    }
    setPhoneError('')
    // Store as +92 local number unless already international; server re-normalizes to E.164
    const normalized = phone.trim().startsWith('+') ? phone.trim() : `+92${digits}`
    try {
      if (onSave) {
        await onSave({ name, phone: normalized, relationship, priority, alertSms, shareLocation: shareLoc })
      }
      setSaved(true)
    } catch {
      setPhoneError('Could not save contact. Please try again.')
    }
  }

  return (
    <motion.div {...pageAnim} className="flex-1 bg-safora-screen flex flex-col relative">
      <div className="flex-1 flex flex-col px-6 pt-6 pb-24 overflow-y-auto">
        <button onClick={() => nav('contact-list')} className="flex items-center gap-1 text-safora-500 text-sm mb-6 hover:text-safora-700 transition-colors w-fit">
          <ArrowLeft size={16} /> Contact List
        </button>
        <h2 className="text-xl font-bold text-safora-800 mb-6" style={{ fontFamily: 'Poppins, sans-serif' }}>
          {editingContact ? 'Edit Contact' : 'Add Emergency Contact'}
        </h2>

        {!saved ? (
          <div className="space-y-4">
            <div className="flex justify-center mb-4">
              <div className="w-20 h-20 rounded-full bg-safora-100 flex items-center justify-center border-2 border-dashed border-safora-300">
                <Phone size={28} className="text-safora-400" />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-safora-500 mb-1.5 block">Contact Name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-safora-400" size={18} />
                <input type="text" placeholder="e.g. Brother, Friend" className="safora-input" value={name} onChange={e => setName(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-safora-500 mb-1.5 block">Phone Number</label>
              <div className="flex gap-2">
                <div className="flex items-center px-3 py-3 bg-white rounded-xl border border-safora-200 text-sm text-safora-600">+92</div>
                <div className="relative flex-1">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-safora-400" size={18} />
                  <input type="tel" inputMode="numeric" maxLength={15} placeholder="3XX XXXXXXX" className="safora-input !pl-10" value={phone} onChange={e => { setPhone(e.target.value); if (phoneError) setPhoneError('') }} />
                </div>
              </div>
              {phoneError && <p className="text-red-500 text-xs mt-1.5">{phoneError}</p>}
            </div>
            <div>
              <label className="text-xs font-medium text-safora-500 mb-1.5 block">Relationship</label>
              <div className="relative">
                <Star className="absolute left-3.5 top-1/2 -translate-y-1/2 text-safora-400" size={18} />
                <input type="text" placeholder="e.g. Sister, Father, Friend" className="safora-input" value={relationship} onChange={e => setRelationship(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-safora-500 mb-1.5 block">Priority Level</label>
              <div className="flex gap-2">
                {['Primary', 'Secondary', 'Backup'].map((p, i) => (
                  <button key={p} onClick={() => setPriority(2 - i)} className={`flex-1 py-3 rounded-xl text-xs font-medium transition-all ${(2 - i) === priority ? 'bg-safora-600 text-white shadow-md' : 'bg-white text-safora-500 border border-safora-200 hover:border-safora-400'
                    }`}>
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-3 mt-2">
              <div className="flex items-center justify-between p-4 bg-white rounded-xl border border-safora-100">
                <div className="flex items-center gap-3">
                  <AlertTriangle size={16} className="text-safora-600" />
                  <span className="text-sm font-medium text-safora-800">Send Alert SMS</span>
                </div>
                <button onClick={() => setAlertSms(!alertSms)} className={`toggle-track ${alertSms ? 'active' : ''}`}><div className="toggle-thumb" /></button>
              </div>
              <div className="flex items-center justify-between p-4 bg-white rounded-xl border border-safora-100">
                <div className="flex items-center gap-3">
                  <Share2 size={16} className="text-safora-600" />
                  <span className="text-sm font-medium text-safora-800">Share Live Location</span>
                </div>
                <button onClick={() => setShareLoc(!shareLoc)} className={`toggle-track ${shareLoc ? 'active' : ''}`}><div className="toggle-thumb" /></button>
              </div>
            </div>
            <button className="btn-primary mt-4 flex items-center justify-center gap-2" onClick={handleSave} disabled={loading || !name.trim() || !phone.trim()}>
              {loading ? <Loader2 size={18} className="animate-spin" /> : null} {editingContact ? 'Update Contact' : 'Save Contact'}
            </button>
          </div>
        ) : (
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center mt-10">
            <div className="w-20 h-20 rounded-full bg-accent/10 flex items-center justify-center mb-4">
              <CheckCircle2 size={44} className="text-accent" />
            </div>
            <h3 className="text-xl font-bold text-safora-800 mb-2">Contact {editingContact ? 'Updated' : 'Saved'}!</h3>
            <p className="text-safora-500 text-sm mb-6">Emergency contact {editingContact ? 'updated' : 'added'} successfully</p>
            <div className="w-full space-y-3">
              <button className="btn-primary" onClick={() => nav('contact-list')}>View Contacts</button>
              {!editingContact && (
                <button className="btn-secondary" onClick={() => { setSaved(false); setName(''); setPhone(''); setRelationship('') }}>Add Another</button>
              )}
            </div>
          </motion.div>
        )}
      </div>
      <BottomNav active="contact-list" onNavigate={(s) => nav(s)} />
    </motion.div>
  )
}

/* ============================================================
   15. CAMERA MONITORING SCREEN
============================================================ */
export function MonitoringScreen({ nav, activeTrip, onEndTrip, onCancelTrip, onTriggerSOS, geoSpeed = 0, geoDistance = 0, geoTopSpeed = 0, speedLimit = 80, notifSettings, sendNotification, simulate = false, onToggleSimulate, onSimulateCrash }: { nav: Nav; activeTrip?: any; onEndTrip?: () => void; onCancelTrip?: () => void; onTriggerSOS?: () => void; geoSpeed?: number; geoDistance?: number; geoTopSpeed?: number; speedLimit?: number; notifSettings?: { drowsiness?: boolean; speed?: boolean; emergency?: boolean; sound?: boolean }; sendNotification?: (title: string, options?: { body?: string; tag?: string }) => void; simulate?: boolean; onToggleSimulate?: () => void; onSimulateCrash?: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string>('')
  const [timer, setTimer] = useState(0)
  const speed = geoSpeed
  const [aiConnected, setAiConnected] = useState(false)
  const [alertState, setAlertState] = useState<'none' | 'drowsy' | 'distraction' | 'drunk'>('none')
  const [alertCount, setAlertCount] = useState({ drowsy: 0, distraction: 0, drunk: 0 })
  const [showAlert, setShowAlert] = useState(false)
  const alertTriggeredRef = useRef(false)
  const [aiData, setAiData] = useState({
    mood: 'Connecting...',
    moodEmoji: '⏳',
    alertness: '--',
    eyes: '--',
    confidence: 0,
  })

  // Drowsy (sleeping) escalation: warn first, then count down to an automatic
  // emergency call if the driver stays unresponsive. Two-stage, time-based.
  const WARN_UP_SEC = 5          // pure-warning phase before the countdown starts
  const CALL_COUNTDOWN_SEC = 20  // countdown to the emergency call
  const [callCountdown, setCallCountdown] = useState<number | null>(null) // null = not counting yet
  const escIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Configurable via NEXT_PUBLIC_AI_SERVER_URL; otherwise localhost in dev, hosted demo in prod.
  const AI_SERVER =
    process.env.NEXT_PUBLIC_AI_SERVER_URL ||
    (typeof window !== 'undefined' && window.location.hostname === 'localhost'
      ? 'http://localhost:8000'
      : 'https://mudassirkhan3232-safora-ai.hf.space')

  // Start camera
  const startCamera = async () => {
    setCameraActive(false)
    setCameraError('')

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError('This browser does not support camera access.')
      return
    }

    const tryStream = async (constraints: MediaStreamConstraints) => {
      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => { /* autoplay quirks */ })
        setCameraActive(true)
      }
    }

    try {
      await tryStream({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } })
    } catch (e: any) {
      console.error('Camera error, trying fallback:', e)
      try {
        await tryStream({ video: true })
      } catch (e2: any) {
        const name = e2?.name || e?.name || ''
        let msg: string
        if (name === 'NotAllowedError' || name === 'SecurityError') {
          msg = 'Camera permission denied. Tap aA in the address bar → Website Settings → Camera → Allow.'
        } else if (name === 'NotFoundError' || name === 'OverconstrainedError') {
          msg = 'No camera found. iOS Simulator: open Simulator menu → Features → Camera → choose a source.'
        } else if (name === 'NotReadableError' || name === 'AbortError') {
          msg = 'Camera is busy or unavailable. Close other apps using it and tap Restart Camera.'
        } else {
          msg = `Camera unavailable${name ? ` (${name})` : ''}. Tap Restart Camera.`
        }
        setCameraError(msg)
      }
    }
  }

  useEffect(() => {
    startCamera()
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream
        stream.getTracks().forEach(t => t.stop())
      }
    }
  }, [])

  // Check AI server health
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch(`${AI_SERVER}/health`)
        const data = await res.json()
        setAiConnected(data.model_loaded === true)
      } catch {
        setAiConnected(false)
      }
    }
    checkHealth()
    const interval = setInterval(checkHealth, 10000)
    return () => clearInterval(interval)
  }, [])

  // Timer
  useEffect(() => {
    const t = setInterval(() => setTimer(s => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  // Send frames to AI server for prediction
  useEffect(() => {
    if (!cameraActive) return
    let running = true

    const captureAndPredict = async () => {
      while (running) {
        if (videoRef.current && canvasRef.current) {
          const video = videoRef.current
          const canvas = canvasRef.current
          canvas.width = 320
          canvas.height = 240
          const ctx = canvas.getContext('2d')
          if (ctx && video.readyState >= 2) {
            ctx.drawImage(video, 0, 0, 320, 240)
            const base64 = canvas.toDataURL('image/jpeg', 0.6)

            try {
              const res = await fetch(`${AI_SERVER}/predict`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ image: base64 }),
              })
              const data = await res.json()
              if (data.success) {
                setAiConnected(true)
                setAiData({
                  mood: data.mood,
                  moodEmoji: data.emoji,
                  alertness: data.alertness,
                  eyes: data.eyes,
                  confidence: data.confidence,
                })

                // Alert logic based on detection
                const prediction = data.prediction as string
                if (prediction === 'drunk' || prediction === 'drowsy' || prediction === 'distraction') {
                  setAlertCount(prev => {
                    const newCount = { ...prev, [prediction]: (prev[prediction as keyof typeof prev] || 0) + 1 }

                    // DRUNK: 5 consecutive = immediate SOS (always active — safety critical)
                    if (prediction === 'drunk' && newCount.drunk >= 5 && !alertTriggeredRef.current) {
                      alertTriggeredRef.current = true
                      setAlertState('drunk')
                      setShowAlert(true)
                      if (sendNotification && notifSettings?.emergency !== false) {
                        sendNotification('IMPAIRED DRIVING DETECTED', { body: 'Emergency contacts will be notified.', tag: 'drunk-alert' })
                      }
                    }
                    // DROWSY: 5 consecutive = drowsy alert (respects setting)
                    else if (prediction === 'drowsy' && newCount.drowsy >= 5 && notifSettings?.drowsiness !== false) {
                      setAlertState('drowsy')
                      setShowAlert(true)
                      newCount.drowsy = 0
                      if (sendNotification) {
                        sendNotification('Drowsiness Detected', { body: 'You appear tired. Please take a break.', tag: 'drowsy-alert' })
                      }
                    }
                    // DISTRACTION: 4 consecutive = distraction alert (respects setting)
                    else if (prediction === 'distraction' && newCount.distraction >= 4 && notifSettings?.drowsiness !== false) {
                      setAlertState('distraction')
                      setShowAlert(true)
                      newCount.distraction = 0
                      if (sendNotification) {
                        sendNotification('Distraction Detected', { body: 'Please keep your eyes on the road!', tag: 'distraction-alert' })
                      }
                    }
                    return newCount
                  })
                } else {
                  // Normal - reset counters
                  setAlertCount({ drowsy: 0, distraction: 0, drunk: 0 })
                  if (alertState !== 'drunk') {
                    setAlertState('none')
                  }
                }
              }
            } catch {
              setAiConnected(false)
            }
          }
        }
        // Wait 500ms between frames (~2 FPS to keep it light)
        await new Promise(r => setTimeout(r, 500))
      }
    }

    captureAndPredict()
    return () => { running = false }
  }, [cameraActive]) // eslint-disable-line react-hooks/exhaustive-deps

  // Drunk auto-SOS: trigger after 5 seconds if not dismissed
  useEffect(() => {
    if (alertState === 'drunk' && showAlert) {
      const t = setTimeout(() => {
        if (onTriggerSOS) onTriggerSOS()
        nav('emergency-call')
      }, 5000)
      return () => clearTimeout(t)
    }
  }, [alertState, showAlert]) // eslint-disable-line react-hooks/exhaustive-deps

  // Drowsy (sleeping) escalation — Stage 1: warn for WARN_UP_SEC, then Stage 2:
  // a CALL_COUNTDOWN_SEC countdown to an automatic emergency call. Dismissing the
  // alert or returning to safe driving (alertState → 'none') cancels it.
  useEffect(() => {
    const clear = () => {
      if (escIntervalRef.current) { clearInterval(escIntervalRef.current); escIntervalRef.current = null }
    }
    if (alertState !== 'drowsy' || !showAlert) {
      clear()
      setCallCountdown(null)
      return
    }
    setCallCountdown(null) // Stage 1: warn-up (no countdown shown yet)
    const warmup = setTimeout(() => {
      let left = CALL_COUNTDOWN_SEC
      setCallCountdown(left)
      escIntervalRef.current = setInterval(() => {
        left -= 1
        if (left <= 0) {
          clear()
          setCallCountdown(0)
          // Unresponsive sleeping driver → place the emergency call.
          // The emergency-call screen fires the call (forceCall) on mount.
          nav('emergency-call')
        } else {
          setCallCountdown(left)
        }
      }, 1000)
    }, WARN_UP_SEC * 1000)
    return () => { clearTimeout(warmup); clear() }
  }, [alertState, showAlert]) // eslint-disable-line react-hooks/exhaustive-deps

  // Play alert sound (respects sound setting)
  useEffect(() => {
    if (showAlert && alertState !== 'none' && notifSettings?.sound !== false) {
      try {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.frequency.value = alertState === 'drunk' ? 880 : alertState === 'drowsy' ? 520 : 660
        gain.gain.value = 0.3
        osc.start()
        setTimeout(() => { osc.stop(); ctx.close() }, alertState === 'drunk' ? 2000 : 1000)
      } catch { /* silent */ }
    }
  }, [showAlert, alertState, notifSettings?.sound])

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  }

  const maxSpeedGauge = Math.max(140, geoTopSpeed + 20, speed + 20) // dynamic max based on actual speed
  // speedLimit comes from the user's settings (prop), defaulting to 80 km/h
  const speedPercent = Math.min((speed / maxSpeedGauge) * 100, 100)
  const speedLimitPercent = (speedLimit / maxSpeedGauge) * 100

  const handleStop = async () => {
    if (!confirm('End this trip and save the summary?')) return
    if (onEndTrip) await onEndTrip()
    nav('trip-summary')
  }

  const handleDiscard = () => {
    if (!confirm('Discard this trip? It will be cancelled and not saved to your history.')) return
    if (onCancelTrip) onCancelTrip()
    else nav('dashboard')
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="flex-1 flex flex-col bg-gray-900 relative overflow-hidden">

      {/* Camera Feed */}
      <div className="relative flex-1 min-h-[50%]">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
          style={{ transform: 'scaleX(-1)' }}
        />

        {!cameraActive && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-800 px-6 text-center">
            {cameraError ? (
              <>
                <AlertTriangle size={28} className="text-amber-400 mb-2" />
                <p className="text-amber-200 text-sm font-medium mb-2">Camera unavailable</p>
                <p className="text-gray-400 text-xs leading-relaxed mb-3">{cameraError}</p>
                <button
                  onClick={startCamera}
                  className="px-4 py-2 bg-safora-600 text-white text-xs rounded-lg font-semibold hover:bg-safora-700 active:scale-95 transition-all"
                >
                  Restart Camera
                </button>
              </>
            ) : (
              <>
                <Loader2 size={20} className="animate-spin text-safora-400 mb-2" />
                <p className="text-gray-400 text-sm">Starting camera...</p>
              </>
            )}
          </div>
        )}

        {/* Face Detection Box */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <motion.div
            animate={{ scale: [1, 1.02, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="w-44 h-44 relative"
          >
            {/* Corner brackets - color changes based on detection */}
            {(() => {
              const boxColor = alertState === 'drunk' ? 'border-red-500' : alertState === 'drowsy' ? 'border-amber-400' : alertState === 'distraction' ? 'border-orange-400' : 'border-green-400'
              return (
                <>
                  <div className={`absolute top-0 left-0 w-8 h-8 border-t-[3px] border-l-[3px] ${boxColor} rounded-tl-lg`} />
                  <div className={`absolute top-0 right-0 w-8 h-8 border-t-[3px] border-r-[3px] ${boxColor} rounded-tr-lg`} />
                  <div className={`absolute bottom-0 left-0 w-8 h-8 border-b-[3px] border-l-[3px] ${boxColor} rounded-bl-lg`} />
                  <div className={`absolute bottom-0 right-0 w-8 h-8 border-b-[3px] border-r-[3px] ${boxColor} rounded-br-lg`} />
                </>
              )
            })()}
          </motion.div>
        </div>

        {/* Scan line */}
        <motion.div
          animate={{ y: ['0%', '100%', '0%'] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
          className="absolute left-[20%] right-[20%] h-[2px] bg-gradient-to-r from-transparent via-blue-400/60 to-transparent pointer-events-none"
          style={{ top: '30%' }}
        />

        {/* Top overlay */}
        <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between">
          <button onClick={() => nav('dashboard')} className="w-10 h-10 rounded-full bg-black/40 backdrop-blur flex items-center justify-center">
            <ArrowLeft size={20} className="text-white" />
          </button>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 backdrop-blur">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-red-400 text-xs font-bold">REC</span>
            <span className="text-white text-xs font-mono">{formatTime(timer)}</span>
          </div>
          <button className="w-10 h-10 rounded-full bg-black/40 backdrop-blur flex items-center justify-center">
            <Settings size={20} className="text-white" />
          </button>
        </div>

        <div className="absolute bottom-3 left-3 flex flex-col gap-2">
          {/* AI Confidence Badge */}
          <div className="px-3 py-1.5 rounded-lg bg-black/60 backdrop-blur flex items-center gap-2">
            <div className="flex gap-0.5">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className={`w-1 rounded-full ${i <= Math.floor(aiData.confidence / 25) ? 'bg-green-400' : 'bg-gray-600'}`}
                  style={{ height: 6 + i * 3 }} />
              ))}
            </div>
            <span className="text-white text-xs font-bold">AI: {aiData.confidence}%</span>
          </div>

          {/* Restart Camera Button */}
          <button
            onClick={startCamera}
            className="px-3 py-1.5 rounded-lg bg-safora-600/80 backdrop-blur text-white text-[10px] font-bold flex items-center gap-1.5 active:scale-95 transition-transform"
          >
            <Bot size={12} /> Restart Camera
          </button>
        </div>
      </div>

      {/* ALERT OVERLAY */}
      {showAlert && alertState !== 'none' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute inset-0 z-50 flex items-center justify-center"
          style={{
            background: alertState === 'drunk'
              ? 'rgba(220, 38, 38, 0.95)'
              : alertState === 'drowsy'
                ? 'rgba(245, 158, 11, 0.95)'
                : 'rgba(239, 68, 68, 0.9)',
          }}
        >
          <div className="flex flex-col items-center px-8 text-center">
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 0.6, repeat: Infinity }}
              className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center mb-6"
            >
              <span className="text-5xl">
                {alertState === 'drunk' ? '🚨' : alertState === 'drowsy' ? '😴' : '📱'}
              </span>
            </motion.div>

            <h2 className="text-3xl font-black text-white mb-2" style={{ fontFamily: 'Poppins, sans-serif' }}>
              {alertState === 'drunk' ? 'IMPAIRED DRIVING!' : alertState === 'drowsy' ? 'DROWSINESS DETECTED!' : 'DISTRACTION DETECTED!'}
            </h2>

            <p className="text-white/80 text-sm mb-6">
              {alertState === 'drunk'
                ? 'Drunk driving detected! Emergency contacts will be notified in 5 seconds.'
                : alertState === 'drowsy'
                  ? (callCountdown === null
                    ? 'You appear tired. Please take a break for your safety.'
                    : 'No response detected — calling your emergency contact.')
                  : 'Please keep your eyes on the road!'}
            </p>

            {alertState === 'drowsy' && callCountdown !== null && (
              <div className="w-full mb-6">
                <p className="text-white text-xl font-black mb-2">📞 Emergency call in {callCountdown}s</p>
                <div className="h-1.5 bg-white/30 rounded-full overflow-hidden self-stretch">
                  <div
                    className="h-full bg-white rounded-full transition-all duration-1000 ease-linear"
                    style={{ width: `${(callCountdown / CALL_COUNTDOWN_SEC) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {alertState === 'drunk' && (
              <motion.div
                initial={{ width: '100%' }}
                animate={{ width: '0%' }}
                transition={{ duration: 5, ease: 'linear' }}
                className="h-1.5 bg-white/60 rounded-full mb-6 self-stretch"
              />
            )}

            <div className="w-full space-y-3">
              {alertState === 'drunk' ? (
                <>
                  <button
                    onClick={() => { setShowAlert(false); setAlertState('none'); alertTriggeredRef.current = false; setAlertCount({ drowsy: 0, distraction: 0, drunk: 0 }) }}
                    className="w-full py-4 bg-white text-red-600 rounded-2xl font-bold text-lg active:scale-95 transition-transform"
                  >
                    I&apos;m Not Impaired - Cancel
                  </button>
                  <button
                    onClick={() => { if (onTriggerSOS) onTriggerSOS(); nav('emergency-call') }}
                    className="w-full py-3.5 bg-white/20 border border-white/30 text-white rounded-2xl font-semibold text-sm"
                  >
                    Call Emergency Now
                  </button>
                </>
              ) : alertState === 'drowsy' ? (
                <>
                  <button
                    onClick={() => { setShowAlert(false); nav('rest-stop') }}
                    className="w-full py-4 bg-white text-amber-600 rounded-2xl font-bold text-base active:scale-95 transition-transform"
                  >
                    Find Rest Stop
                  </button>
                  <button
                    onClick={() => { setShowAlert(false); setAlertState('none') }}
                    className="w-full py-3.5 bg-white/20 border border-white/30 text-white rounded-2xl font-semibold text-sm"
                  >
                    I&apos;m Okay - Continue
                  </button>
                </>
              ) : (
                <button
                  onClick={() => { setShowAlert(false); setAlertState('none') }}
                  className="w-full py-4 bg-white text-red-600 rounded-2xl font-bold text-base active:scale-95 transition-transform"
                >
                  I&apos;m Focused Now
                </button>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {/* Stats Panel */}
      <div className="bg-white rounded-t-3xl p-5 -mt-4 relative z-10">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-100">
            <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider mb-1">MOOD</p>
            <p className={`text-base font-bold ${aiData.mood === 'Tired' ? 'text-amber-500' : 'text-green-500'}`}>
              {aiData.mood} {aiData.moodEmoji}
            </p>
          </div>
          <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-100">
            <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider mb-1">ALERTNESS</p>
            <p className={`text-base font-bold ${aiData.alertness === 'Low' ? 'text-red-500' : aiData.alertness === 'Medium' ? 'text-amber-500' : 'text-green-500'}`}>
              {aiData.alertness}
            </p>
          </div>
          <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-100">
            <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider mb-1">EYES</p>
            <p className={`text-base font-bold ${aiData.eyes === 'Closed' ? 'text-red-500' : 'text-green-500'}`}>
              {aiData.eyes}
            </p>
          </div>
          <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-100">
            <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider mb-1">SPEED</p>
            <p className="text-base font-bold text-gray-800">{speed} km/h</p>
          </div>
        </div>

        {/* Distance & Top Speed */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="p-3.5 bg-blue-50 rounded-xl border border-blue-100">
            <p className="text-[10px] text-blue-400 font-medium uppercase tracking-wider mb-1">DISTANCE</p>
            <p className="text-base font-bold text-blue-700">{geoDistance} km</p>
          </div>
          <div className="p-3.5 bg-orange-50 rounded-xl border border-orange-100">
            <p className="text-[10px] text-orange-400 font-medium uppercase tracking-wider mb-1">TOP SPEED</p>
            <p className="text-base font-bold text-orange-700">{geoTopSpeed} km/h</p>
          </div>
        </div>

        {/* Speed Bar */}
        <div className="mb-4">
          <div className="relative h-2.5 bg-gray-100 rounded-full overflow-visible">
            {/* Gradient bar */}
            <div
              className="h-full rounded-full"
              style={{
                width: `${speedPercent}%`,
                background: speed > 80
                  ? 'linear-gradient(90deg, #22C55E 0%, #EAB308 50%, #EF4444 100%)'
                  : 'linear-gradient(90deg, #22C55E 0%, #EAB308 100%)',
              }}
            />
            {/* Speed limit marker */}
            <div className="absolute top-[-4px] bottom-[-4px] w-[3px] bg-red-500 rounded-full"
              style={{ left: `${speedLimitPercent}%` }} />
          </div>
          <div className="flex justify-between mt-1.5">
            <span className="text-[10px] text-gray-400">0</span>
            <span className="text-[10px] text-red-500 font-semibold" style={{ marginLeft: `${speedLimitPercent - 10}%` }}>{speedLimit} limit</span>
            <span className="text-[10px] text-gray-400">{maxSpeedGauge}</span>
          </div>
        </div>

        {/* Hidden canvas for frame capture */}
        <canvas ref={canvasRef} className="hidden" />

        {/* AI Status */}
        <div className={`flex items-center gap-2 px-4 py-3 rounded-xl border mb-4 ${aiConnected ? 'bg-green-50 border-green-100' : 'bg-amber-50 border-amber-100'
          }`}>
          <div className={`w-2.5 h-2.5 rounded-full animate-pulse ${aiConnected ? 'bg-green-500' : 'bg-amber-500'}`} />
          <span className={`text-xs font-medium ${aiConnected ? 'text-green-700' : 'text-amber-700'}`}>
            {aiConnected ? 'AI Model Active · Processing Frames' : 'AI Server Starting · Please wait...'}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button onClick={handleStop} className="flex-1 py-3 bg-red-500 text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 transition-transform">
            <CircleStop size={18} /> Stop Trip
          </button>
          <button onClick={onTriggerSOS} className="w-14 h-12 bg-red-100 rounded-xl flex items-center justify-center active:scale-95 transition-transform border border-red-200">
            <Shield size={22} className="text-red-500" />
          </button>
        </div>
        <button onClick={handleDiscard} className="w-full mt-2 py-2 text-white/40 hover:text-white/70 text-xs font-medium transition-colors">
          Discard trip (don&rsquo;t save)
        </button>

        {/* Demo controls — test speed/crash features without a moving phone */}
        <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-xs font-semibold">Demo mode</p>
              <p className="text-white/40 text-[10px]">Simulate driving speed (for testing on desktop)</p>
            </div>
            <button onClick={onToggleSimulate} className={`toggle-track ${simulate ? 'active' : ''}`}>
              <div className="toggle-thumb" />
            </button>
          </div>
          <button onClick={onSimulateCrash} className="w-full mt-2.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 text-xs font-medium transition-colors">
            Simulate crash
          </button>
        </div>
      </div>
    </motion.div>
  )
}
