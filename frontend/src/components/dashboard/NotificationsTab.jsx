import { useState, useEffect } from 'react'
import { Bell, Mail, CheckCircle, XCircle, Clock } from 'lucide-react'
import api from '../../lib/api'

function timeAgo(dateStr) {
  if (!dateStr) return ''
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 30) return `${days}d ago`
  return `${Math.floor(days / 30)}mo ago`
}

const TYPE_ICON = {
  recruiter_reply: Mail,
  agent_complete: CheckCircle,
  agent_failed: XCircle,
  system: Bell,
}

export default function NotificationsTab() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchAll = () => {
    api.get('/notifications?per_page=100')
      .then(res => setNotifications(res.data.notifications || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(fetchAll, [])

  const markRead = async (n) => {
    if (!n.is_read) {
      try {
        await api.post(`/notifications/${n.id}/read`)
        setNotifications(prev => prev.map(x => x.id === n.id ? { ...x, is_read: true } : x))
      } catch {}
    }
    if (n.redirect_url) window.open(n.redirect_url, '_blank')
  }

  const markAllRead = async () => {
    const unread = notifications.filter(n => !n.is_read)
    await Promise.all(unread.map(n => api.post(`/notifications/${n.id}/read`).catch(() => {})))
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
  }

  if (loading) {
    return <div className="animate-pulse space-y-3 py-4">{[1,2,3].map(i => <div key={i} className="h-16 bg-surface rounded-xl" />)}</div>
  }

  if (!notifications.length) {
    return (
      <div className="text-center py-16 bg-white rounded-2xl border border-border-subtle">
        <Bell className="w-10 h-10 text-text-tertiary mx-auto mb-3" />
        <p className="text-text-secondary font-medium">No notifications yet</p>
      </div>
    )
  }

  const hasUnread = notifications.some(n => !n.is_read)

  return (
    <div>
      {hasUnread && (
        <div className="mb-4 flex justify-end">
          <button onClick={markAllRead} className="text-sm text-brand hover:text-brand-hover font-semibold transition cursor-pointer">
            Mark all as read
          </button>
        </div>
      )}

      <div className="space-y-2">
        {notifications.map(n => {
          const Icon = TYPE_ICON[n.type] || Bell
          return (
            <div
              key={n.id}
              onClick={() => markRead(n)}
              className={`flex items-start gap-3 p-4 rounded-xl cursor-pointer transition hover:shadow-sm ${
                n.is_read ? 'bg-white border border-border-subtle' : 'bg-brand-light/50 border border-brand/20'
              }`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                n.is_read ? 'bg-surface text-text-tertiary' : 'bg-brand-light text-brand'
              }`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm ${n.is_read ? 'text-text-secondary' : 'text-brand-dark font-semibold'}`}>{n.title}</p>
                {n.body && <p className="text-xs text-text-tertiary mt-0.5 line-clamp-2">{n.body}</p>}
              </div>
              <span className="text-xs text-text-tertiary shrink-0 whitespace-nowrap flex items-center gap-1">
                <Clock className="w-3 h-3" /> {timeAgo(n.created_at)}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
