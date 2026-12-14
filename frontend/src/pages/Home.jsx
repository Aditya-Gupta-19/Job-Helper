import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'
import {
  Search, Users, BarChart3, ArrowRight, Briefcase, Mail,
  CheckCircle2, Circle, Sparkles, TrendingUp, Send, FileText,
  Target, Zap, ChevronRight, Bell, MessageSquare, Clock, Flame,
  ArrowUpRight, CalendarCheck
} from 'lucide-react'
import api from '../lib/api'

function useAnimatedNumber(target, duration = 1200) {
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

function LiveBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-emerald-500/90 text-white text-[10px] font-bold rounded-full uppercase tracking-wider backdrop-blur">
      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
      Live
    </span>
  )
}

function StatusPill({ status }) {
  const map = {
    sent: ['Delivered', 'bg-blue-500/10 text-blue-600'],
    delivered: ['Delivered', 'bg-blue-500/10 text-blue-600'],
    opened: ['Opened', 'bg-amber-500/10 text-amber-600'],
    replied: ['Replied', 'bg-emerald-500/10 text-emerald-600'],
    applied: ['Applied', 'bg-purple-500/10 text-purple-600'],
    pending: ['Pending', 'bg-surface text-text-tertiary'],
  }
  const [label, cls] = map[status?.toLowerCase()] || map.pending
  return <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide ${cls}`}>{label}</span>
}

function getDynamicGreeting(name, roles, stats) {
  const hour = new Date().getHours()
  const timeGreeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const lines = [`${timeGreeting}, ${name || 'there'}!`]

  if (roles.length > 0) {
    const role = roles[0]
    if (stats?.emails_replied > 0) {
      lines.push(`You've received ${stats.emails_replied} ${stats.emails_replied === 1 ? 'reply' : 'replies'} from recruiters. Keep the momentum going!`)
    } else if (stats?.emails_sent > 0) {
      lines.push(`You've sent ${stats.emails_sent} outreach ${stats.emails_sent === 1 ? 'email' : 'emails'}. Replies typically come within 48 hours.`)
    } else {
      lines.push(`Ready to find your next ${role} role? Start by reaching out to recruiters.`)
    }
  } else {
    lines.push('Set your target role to unlock personalized job matches and recruiter recommendations.')
  }

  return lines
}

export default function Home() {
  const { user, settings } = useAuthContext()
  const name = user?.user_metadata?.full_name || user?.email?.split('@')[0] || ''
  const [stats, setStats] = useState(null)
  const [recentEmails, setRecentEmails] = useState([])
  const [notifications, setNotifications] = useState([])

  useEffect(() => {
    api.get('/dashboard/stats').then(r => setStats(r.data)).catch(() => {})
    api.get('/dashboard/emails', { params: { page: 1, per_page: 5 } })
      .then(r => setRecentEmails(r.data?.emails || []))
      .catch(() => {})
    api.get('/notifications', { params: { limit: 5 } })
      .then(r => setNotifications(r.data?.notifications || []))
      .catch(() => {})
  }, [])

  const roles = settings?.search_role
    ? settings.search_role.split(',').map(r => r.trim()).filter(Boolean)
    : []

  const checklist = [
    { done: roles.length > 0, label: 'Set target role', link: '/settings', linkLabel: 'Set role' },
    { done: settings?.has_gmail, label: 'Connect Gmail', link: '/settings', linkLabel: 'Connect' },
    { done: !!settings?.resume_url, label: 'Upload resume', link: '/settings', linkLabel: 'Upload' },
    { done: (stats?.applications_total || 0) > 0, label: 'Apply to your first job', link: '/jobs', linkLabel: 'Find jobs' },
  ]
  const completedCount = checklist.filter(c => c.done).length
  const allDone = completedCount === checklist.length

  const emailsSent = useAnimatedNumber(stats?.emails_sent ?? 0)
  const replies = useAnimatedNumber(stats?.emails_replied ?? 0)
  const apps = useAnimatedNumber(stats?.applications_total ?? 0)
  const responseRate = stats ? Math.round(stats.response_rate * 100) : 0
  const animatedRate = useAnimatedNumber(responseRate)

  const greeting = getDynamicGreeting(name, roles, stats)
  const todayEmails = recentEmails.filter(e => {
    if (!e.sent_at) return false
    const d = new Date(e.sent_at)
    const now = new Date()
    return d.toDateString() === now.toDateString()
  })
  const todayReplies = recentEmails.filter(e => e.status === 'replied' && e.replied_at && new Date(e.replied_at).toDateString() === new Date().toDateString())

  return (
    <div className="animate-fade-in-up space-y-6">
      {/* Hero Section — Dynamic Blue Box */}
      <div className="relative overflow-hidden bg-gradient-to-br from-brand via-brand-hover to-brand-dark rounded-2xl text-white">
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/4" />
        <div className="absolute top-1/2 right-1/3 w-32 h-32 bg-white/3 rounded-full" />

        <div className="relative grid lg:grid-cols-5 gap-6 p-6 sm:p-8">
          {/* Left — Welcome & Dynamic Messages */}
          <div className="lg:col-span-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/15 rounded-full text-xs font-medium mb-4 backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5" /> AI-Powered Job Assistant
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
              {greeting[0]}
            </h1>
            <p className="mt-2 text-white/80 text-sm sm:text-base max-w-lg leading-relaxed">
              {greeting[1]}
            </p>

            {roles.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {roles.map(r => (
                  <span key={r} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/15 rounded-lg text-xs font-semibold backdrop-blur-sm">
                    <Target className="w-3 h-3" /> {r}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/jobs"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-brand font-semibold text-sm rounded-xl hover:bg-white/90 transition shadow-lg shadow-black/10"
              >
                <Search className="w-4 h-4" /> Search Jobs
              </Link>
              <Link
                to="/recruiters"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/15 text-white font-semibold text-sm rounded-xl hover:bg-white/25 transition backdrop-blur-sm"
              >
                <Users className="w-4 h-4" /> Browse Recruiters
              </Link>
            </div>
          </div>

          {/* Right — Today's Pulse Panel */}
          <div className="lg:col-span-2">
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white/80">Today's Pulse</h3>
                <LiveBadge />
              </div>

              <div className="grid grid-cols-2 gap-2 mb-3">
                <div className="bg-white/10 rounded-lg p-3 text-center">
                  <p className="text-2xl font-extrabold tabular-nums">{todayEmails.length}</p>
                  <p className="text-[10px] text-white/60 font-medium mt-0.5">Emails Today</p>
                </div>
                <div className="bg-white/10 rounded-lg p-3 text-center">
                  <p className="text-2xl font-extrabold tabular-nums">{todayReplies.length}</p>
                  <p className="text-[10px] text-white/60 font-medium mt-0.5">Replies Today</p>
                </div>
              </div>

              {/* Notification items */}
              <div className="space-y-1.5">
                {stats?.emails_replied > 0 && (
                  <div className="flex items-center gap-2 px-2.5 py-2 bg-emerald-500/20 rounded-lg">
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span className="text-[11px] text-white/90 font-medium">{stats.emails_replied} recruiter {stats.emails_replied === 1 ? 'reply' : 'replies'} received</span>
                  </div>
                )}
                {notifications.slice(0, 2).map((n, i) => (
                  <div key={i} className="flex items-center gap-2 px-2.5 py-2 bg-white/5 rounded-lg">
                    <Bell className="w-3.5 h-3.5 text-white/50 shrink-0" />
                    <span className="text-[11px] text-white/70 truncate">{n.message || n.title || 'New notification'}</span>
                  </div>
                ))}
                {notifications.length === 0 && !stats?.emails_replied && (
                  <div className="flex items-center gap-2 px-2.5 py-2 bg-white/5 rounded-lg">
                    <Flame className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="text-[11px] text-white/70">Start outreach to see activity here</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats — animated counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Emails Sent', value: emailsSent, icon: Send, gradient: 'from-brand/5 to-brand/10', iconBg: 'bg-brand-light text-brand' },
          { label: 'Replies', value: replies, icon: Mail, gradient: 'from-emerald-50 to-emerald-100/50', iconBg: 'bg-emerald-100 text-emerald-600' },
          { label: 'Applications', value: apps, icon: FileText, gradient: 'from-purple-50 to-purple-100/50', iconBg: 'bg-purple-100 text-purple-600' },
          { label: 'Response Rate', value: `${animatedRate}%`, icon: TrendingUp, gradient: 'from-amber-50 to-amber-100/50', iconBg: 'bg-amber-100 text-amber-600' },
        ].map(s => (
          <div key={s.label} className={`bg-gradient-to-br ${s.gradient} border border-border-subtle rounded-2xl p-5 hover:shadow-lg hover:shadow-brand/5 transition-all duration-300 hover:-translate-y-0.5`}>
            <div className="flex items-center gap-3 mb-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.iconBg}`}>
                <s.icon className="w-4.5 h-4.5" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-brand-dark tabular-nums">{s.value}</p>
            <p className="text-xs text-text-tertiary mt-1 font-medium">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Activity Feed + Getting Started side-by-side */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Activity Feed */}
        <div className="lg:col-span-3 bg-white border border-border-subtle rounded-2xl overflow-hidden hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-border-subtle bg-gradient-to-r from-white to-surface/30">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-brand-dark">Recent Activity</h2>
              <LiveBadge />
            </div>
            <Link to="/dashboard?tab=emails" className="text-xs font-semibold text-brand hover:underline flex items-center gap-1">
              View all <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>

          {recentEmails.length > 0 ? (
            <div className="divide-y divide-border-subtle">
              {recentEmails.map((e, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3 hover:bg-brand-light/20 transition group">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-light to-brand/20 flex items-center justify-center shrink-0">
                    <span className="text-[11px] font-bold text-brand">
                      {(e.recruiter_name || e.recipient_email || '??').slice(0, 2).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-brand-dark truncate group-hover:text-brand transition">
                        {e.recruiter_name || e.recipient_email}
                      </p>
                      <StatusPill status={e.status} />
                    </div>
                    <p className="text-xs text-text-tertiary truncate">
                      {e.company || 'Unknown'} · {e.subject || 'No subject'}
                    </p>
                  </div>
                  <span className="text-[10px] text-text-tertiary shrink-0 hidden sm:block">
                    {e.sent_at ? new Date(e.sent_at).toLocaleDateString() : ''}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-5 py-10 text-center">
              <div className="w-14 h-14 rounded-2xl bg-brand-light/50 flex items-center justify-center mx-auto mb-3">
                <Mail className="w-7 h-7 text-brand" />
              </div>
              <p className="text-sm font-bold text-brand-dark">No emails sent yet</p>
              <p className="text-xs text-text-tertiary mt-1">Start by browsing recruiters and sending outreach</p>
              <Link to="/recruiters" className="inline-flex items-center gap-1.5 mt-3 text-xs font-semibold text-brand hover:underline">
                Browse Recruiters <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          )}
        </div>

        {/* Getting Started / Quick Actions */}
        <div className="lg:col-span-2 space-y-6">
          {!allDone && (
            <div className="bg-white border border-border-subtle rounded-2xl p-5 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-brand-dark flex items-center gap-2">
                  <CalendarCheck className="w-4 h-4 text-brand" /> Getting Started
                </h2>
                <span className="text-xs font-bold text-brand bg-brand-light px-2 py-0.5 rounded-full">{completedCount}/{checklist.length}</span>
              </div>
              <div className="w-full h-2 bg-surface rounded-full overflow-hidden mb-4">
                <div
                  className="h-full bg-gradient-to-r from-brand to-brand-hover rounded-full transition-all duration-700"
                  style={{ width: `${(completedCount / checklist.length) * 100}%` }}
                />
              </div>
              <div className="space-y-2">
                {checklist.map((c, i) => (
                  <div key={i} className={`flex items-center justify-between p-2.5 rounded-xl transition ${c.done ? 'bg-success/5' : 'bg-surface hover:bg-brand-light/20'}`}>
                    <div className="flex items-center gap-2.5">
                      {c.done
                        ? <CheckCircle2 className="w-4 h-4 text-success" />
                        : <Circle className="w-4 h-4 text-text-tertiary" />}
                      <span className={`text-xs font-medium ${c.done ? 'text-success line-through' : 'text-brand-dark'}`}>
                        {c.label}
                      </span>
                    </div>
                    {!c.done && (
                      <Link to={c.link} className="text-[10px] font-bold text-brand hover:underline flex items-center gap-0.5">
                        {c.linkLabel} <ChevronRight className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div className="space-y-3">
            {[
              { to: '/jobs', title: 'Search Jobs', desc: 'Find matching positions', icon: Search, gradient: 'hover:border-brand/40 hover:bg-brand-light/10' },
              { to: '/recruiters', title: 'Browse Recruiters', desc: '4,700+ indexed recruiters', icon: Users, gradient: 'hover:border-emerald-500/40 hover:bg-emerald-50/50' },
              { to: '/dashboard', title: 'View Dashboard', desc: 'Track outreach & apps', icon: BarChart3, gradient: 'hover:border-purple-500/40 hover:bg-purple-50/50' },
            ].map(a => (
              <Link
                key={a.to}
                to={a.to}
                className={`group flex items-center gap-4 bg-white rounded-xl p-4 border border-border-subtle transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 ${a.gradient}`}
              >
                <div className="w-10 h-10 rounded-xl bg-surface flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                  <a.icon className="w-5 h-5 text-text-secondary group-hover:text-brand transition" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-brand-dark group-hover:text-brand transition-colors">{a.title}</p>
                  <p className="text-xs text-text-tertiary">{a.desc}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-text-tertiary group-hover:text-brand group-hover:translate-x-1 transition-all shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
