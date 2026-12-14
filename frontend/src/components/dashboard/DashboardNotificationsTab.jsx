import { useState, useEffect } from 'react'
import { Bell, CheckCircle2, Mail, FileText, AlertCircle } from 'lucide-react'
import api from '../../lib/api'

const TYPE_CONFIG = {
  recruiter_reply: { icon: Mail, color: 'bg-emerald-50 text-emerald-600', label: 'Reply' },
  agent_complete: { icon: CheckCircle2, color: 'bg-brand-light text-brand', label: 'Agent' },
  agent_failed: { icon: AlertCircle, color: 'bg-red-50 text-red-600', label: 'Error' },
  application: { icon: FileText, color: 'bg-purple-50 text-purple-600', label: 'Application' },
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

export default function DashboardNotificationsTab() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/notifications', { params: { per_page: 50 } })
      .then(r => {
        const data = r.data?.notifications || r.data || []
        setNotifications(Array.isArray(data) ? data : [])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const markRead = async (id) => {
    try {
      await api.post(`/notifications/${id}/read`)
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
    } catch {}
  }

  const markAllRead = async () => {
    const unread = notifications.filter(n => !n.is_read)
    await Promise.all(unread.map(n => api.post(`/notifications/${n.id}/read`).catch(() => {})))
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map(i => <div key={i} className="h-16 bg-surface rounded-xl animate-pulse" />)}
      </div>
    )
  }

  const unreadCount = notifications.filter(n => !n.is_read).length

  if (!notifications.length) {
    return (
      <div className="text-center py-12">
        <Bell className="w-10 h-10 text-text-tertiary mx-auto mb-3" />
        <p className="text-sm font-semibold text-text-secondary">No notifications</p>
        <p className="text-xs text-text-tertiary mt-1">You'll be notified when recruiters reply or agents complete tasks</p>
      </div>
    )
  }

  return (
    <div>
      {unreadCount > 0 && (
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider">
            {unreadCount} unread
          </p>
          <button
            onClick={markAllRead}
            className="text-xs text-brand font-semibold hover:underline cursor-pointer"
          >
            Mark all read
          </button>
        </div>
      )}
      <div className="space-y-2">
        {notifications.map(n => {
          const cfg = TYPE_CONFIG[n.type] || TYPE_CONFIG.recruiter_reply
          const Icon = cfg.icon
          return (
            <div
              key={n.id}
              onClick={() => !n.is_read && markRead(n.id)}
              className={`flex items-start gap-3 p-3.5 rounded-xl border transition cursor-pointer ${
                n.is_read
                  ? 'bg-white border-border-subtle opacity-70'
                  : 'bg-brand-light/20 border-brand/20 hover:border-brand/40'
              }`}
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${cfg.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-brand-dark truncate">{n.title}</p>
                  {!n.is_read && <span className="w-2 h-2 rounded-full bg-brand shrink-0" />}
                </div>
                {n.body && (
                  <p className="text-xs text-text-secondary mt-0.5 line-clamp-2">{n.body}</p>
                )}
              </div>
              <span className="text-[10px] text-text-tertiary whitespace-nowrap shrink-0">
                {timeAgo(n.created_at)}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
