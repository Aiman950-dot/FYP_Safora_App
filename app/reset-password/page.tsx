'use client'

import { useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Lock, Eye, EyeOff, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import { Logo, LogoIcon } from '@/components/Logo'

function ResetPasswordForm() {
  const params = useSearchParams()
  const router = useRouter()
  const token = params.get('token') || ''

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const submit = async () => {
    setError('')
    if (password.length < 6) return setError('Password must be at least 6 characters')
    if (password !== confirm) return setError('Passwords do not match')
    if (!token) return setError('Missing reset token. Open the link from your email again.')

    setLoading(true)
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      const data = await res.json()
      if (data.success) {
        setDone(true)
      } else {
        setError(data.error || 'Could not reset password.')
      }
    } catch {
      setError('Network error. Please try again.')
    }
    setLoading(false)
  }

  if (done) {
    return (
      <div className="flex flex-col items-center text-center px-8 pt-16">
        <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mb-4">
          <CheckCircle2 size={36} className="text-emerald-500" />
        </div>
        <h2 className="text-xl font-bold text-safora-800 mb-2">Password updated</h2>
        <p className="text-safora-500 text-sm mb-8">You can now sign in with your new password.</p>
        <button onClick={() => router.push('/')} className="btn-primary w-full max-w-xs">Go to Sign In</button>
      </div>
    )
  }

  return (
    <div className="flex flex-col px-8 pt-10">
      <div className="flex flex-col items-center mb-8">
        <Logo size="sm" variant="dark" />
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-safora-100 to-safora-200 flex items-center justify-center mt-4 shadow-md">
          <LogoIcon size={56} variant="dark" />
        </div>
      </div>
      <h2 className="text-xl font-bold text-safora-800 mb-2 text-center">Reset Your Password</h2>
      <p className="text-safora-500 text-sm mb-6 text-center">Choose a new password for your account.</p>

      {error && (
        <div className="p-3 bg-red-50 border border-red-100 rounded-lg mb-4 flex items-center gap-2">
          <AlertCircle size={16} className="text-red-500 shrink-0" />
          <p className="text-red-600 text-xs">{error}</p>
        </div>
      )}

      <div className="space-y-4 mb-6">
        <div className="relative">
          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-safora-400" size={18} />
          <input
            type={show ? 'text' : 'password'}
            placeholder="New password"
            className="safora-input"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
          <button onClick={() => setShow(!show)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-safora-400">
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        <div className="relative">
          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-safora-400" size={18} />
          <input
            type={show ? 'text' : 'password'}
            placeholder="Confirm new password"
            className="safora-input"
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && submit()}
          />
        </div>
      </div>

      <button className="btn-primary flex items-center justify-center gap-2" onClick={submit} disabled={loading}>
        {loading && <Loader2 size={18} className="animate-spin" />} Update Password
      </button>

      <button onClick={() => router.push('/')} className="text-safora-500 text-sm font-medium mt-4 text-center hover:underline">
        Back to Sign In
      </button>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <div className="fullscreen-app bg-safora-screen">
      <Suspense fallback={
        <div className="flex-1 flex items-center justify-center">
          <Loader2 size={28} className="animate-spin text-safora-500" />
        </div>
      }>
        <ResetPasswordForm />
      </Suspense>
    </div>
  )
}
