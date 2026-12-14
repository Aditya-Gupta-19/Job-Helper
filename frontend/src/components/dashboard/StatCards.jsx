import { useState, useEffect, useRef } from 'react'
import { Mail, MessageCircle, FileText, TrendingUp } from 'lucide-react'

function useAnimatedNumber(target, duration = 1000) {
  const [value, setValue] = useState(0)
  const prevTarget = useRef(0)

  useEffect(() => {
    if (target === prevTarget.current) return
    const from = prevTarget.current
    prevTarget.current = target
    const start = performance.now()
    const step = (now) => {
      const p = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - p, 3)
      setValue(Math.round(from + (target - from) * eased))
      if (p < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [target, duration])

  return value
}

const cards = [
  { key: 'emails_sent', label: 'Emails Sent', icon: Mail, color: 'bg-brand-light text-brand' },
  { key: 'emails_replied', label: 'Replies Received', icon: MessageCircle, color: 'bg-emerald-50 text-emerald-600' },
  { key: 'applications_total', label: 'Applications', icon: FileText, color: 'bg-purple-50 text-purple-600' },
  { key: 'response_rate', label: 'Response Rate', icon: TrendingUp, color: 'bg-amber-50 text-amber-600', pct: true },
]

export default function StatCards({ stats }) {
  const emailsSent = useAnimatedNumber(stats?.emails_sent ?? 0)
  const replies = useAnimatedNumber(stats?.emails_replied ?? 0)
  const apps = useAnimatedNumber(stats?.applications_total ?? 0)
  const rate = useAnimatedNumber(stats ? Math.round(stats.response_rate * 100) : 0)

  const values = {
    emails_sent: emailsSent,
    emails_replied: replies,
    applications_total: apps,
    response_rate: rate,
  }

  if (!stats) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(c => (
          <div key={c.key} className="bg-white border border-border-subtle rounded-2xl p-5 animate-pulse">
            <div className="h-3 bg-surface rounded w-1/2 mb-3" />
            <div className="h-8 bg-surface rounded w-1/3" />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map(c => (
        <div key={c.key} className="bg-white border border-border-subtle rounded-2xl p-5 hover:shadow-md hover:shadow-brand/5 transition-shadow">
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${c.color}`}>
              <c.icon className="w-4 h-4" />
            </div>
            <p className="text-sm text-text-secondary font-medium">{c.label}</p>
          </div>
          <p className="text-3xl font-extrabold text-brand-dark tabular-nums">
            {c.pct ? `${values[c.key]}%` : values[c.key]}
          </p>
        </div>
      ))}
    </div>
  )
}
