import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Mail, CheckCircle2 } from 'lucide-react'
import api from '../../lib/api'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

export default function GmailStep({ onNext, onBack }) {
  const [connected, setConnected] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const [error, setError] = useState('')
  const [searchParams, setSearchParams] = useSearchParams()

  useEffect(() => {
    const code = searchParams.get('code')
    if (code) {
      setConnecting(true)
      searchParams.delete('code')
      searchParams.delete('scope')
      setSearchParams(searchParams, { replace: true })
      api.post('/onboarding/gmail', { code })
        .then(() => setConnected(true))
        .catch(err => setError(err.response?.data?.detail || 'Failed to connect Gmail'))
        .finally(() => setConnecting(false))
    }
  }, [searchParams, setSearchParams])

  const connectGmail = () => {
    const params = new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      redirect_uri: `${window.location.origin}/onboarding`,
      response_type: 'code',
      scope: 'https://www.googleapis.com/auth/gmail.send',
      access_type: 'offline',
      prompt: 'consent',
    })
    window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params}`
  }

  return (
    <div>
      <div className="w-10 h-10 rounded-xl bg-brand-light flex items-center justify-center mb-4">
        <Mail className="w-5 h-5 text-brand" />
      </div>
      <h2 className="text-lg font-bold text-brand-dark">Connect your Gmail</h2>
      <p className="mt-1 text-sm text-text-secondary">
        Let Job Helper send applications and recruiter emails from your account.
      </p>

      {connected ? (
        <div className="mt-6 p-4 bg-success/10 border border-success/20 rounded-xl text-sm text-success flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" /> Gmail connected successfully
        </div>
      ) : (
        <button
          onClick={connectGmail}
          disabled={connecting}
          className="mt-6 w-full flex items-center justify-center gap-3 h-12 bg-white border border-border-subtle rounded-xl text-sm font-semibold text-brand-dark hover:bg-surface hover:border-brand/30 transition shadow-sm disabled:opacity-50 cursor-pointer"
        >
          {connecting ? 'Connecting...' : (
            <>
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A10.96 10.96 0 0 0 1 12c0 1.77.42 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Connect Gmail
            </>
          )}
        </button>
      )}

      {error && <p className="mt-2 text-sm text-error">{error}</p>}

      <div className="mt-6 flex gap-3">
        <button
          onClick={onBack}
          className="flex-1 h-12 border border-border-subtle text-brand-dark font-semibold rounded-xl hover:bg-surface transition cursor-pointer"
        >
          Back
        </button>
        <button
          onClick={onNext}
          className="flex-1 h-12 bg-brand text-white font-semibold rounded-xl hover:bg-brand-hover transition cursor-pointer"
        >
          {connected ? 'Continue' : 'Skip for now'}
        </button>
      </div>
    </div>
  )
}
