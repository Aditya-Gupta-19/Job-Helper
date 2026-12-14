import { Link } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'
import { Zap, Search, Mail, Shield } from 'lucide-react'

const highlights = [
  { icon: Search, label: 'AI Job Search', value: 'Thousands of listings' },
  { icon: Mail, label: 'Recruiter Outreach', value: '4,000+ indexed' },
  { icon: Shield, label: 'Privacy First', value: 'Your data stays yours' },
]

export default function Login() {
  const { signIn } = useAuthContext()

  return (
    <div className="min-h-screen flex">
      {/* ── Left: Sign-in form ──────────────────────── */}
      <div className="flex-1 flex flex-col justify-center px-8 sm:px-16 lg:px-24 bg-white">
        <div className="w-full max-w-sm mx-auto">
          <Link to="/" className="flex items-center gap-2 mb-12">
            <div className="w-8 h-8 rounded-lg bg-brand flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold text-brand-dark">Job Helper</span>
          </Link>

          <h1 className="text-3xl font-extrabold text-brand-dark">Welcome back</h1>
          <p className="mt-2 text-text-secondary">
            Sign in to continue automating your job search
          </p>

          <button
            onClick={signIn}
            className="mt-8 w-full flex items-center justify-center gap-3 h-12 bg-white border border-border-subtle rounded-xl text-sm font-semibold text-brand-dark hover:bg-surface hover:border-brand/30 transition shadow-sm cursor-pointer"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A10.96 10.96 0 0 0 1 12c0 1.77.42 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Sign in with Google
          </button>

          <p className="mt-6 text-xs text-text-tertiary text-center">
            By signing in, you agree to let Job Helper send emails on your behalf via Gmail
          </p>
        </div>
      </div>

      {/* ── Right: Dark decorative panel ────────────── */}
      <div className="hidden lg:flex flex-1 bg-brand-dark relative overflow-hidden items-center justify-center p-16">
        {/* Background decorations */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-brand rounded-full blur-[100px]" />
          <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-purple-400 rounded-full blur-[80px]" />
        </div>
        <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.3) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

        <div className="relative z-10 max-w-sm">
          <h2 className="text-3xl font-extrabold text-white leading-tight">
            Your AI-powered<br />career copilot
          </h2>
          <p className="mt-4 text-white/50 leading-relaxed">
            Job Helper automates the tedious parts of job searching so you can focus on what matters — acing the interview.
          </p>

          <div className="mt-10 space-y-4">
            {highlights.map(h => (
              <div key={h.label} className="flex items-center gap-4 bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                <div className="w-10 h-10 rounded-lg bg-brand/20 flex items-center justify-center shrink-0">
                  <h.icon className="w-5 h-5 text-brand" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{h.label}</p>
                  <p className="text-xs text-white/40">{h.value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
