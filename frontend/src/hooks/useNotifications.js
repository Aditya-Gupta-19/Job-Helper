import { useState, useEffect, useCallback, useRef } from 'react'
import api from '../lib/api'

export function useNotifications() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const intervalRef = useRef(null)

  const refresh = useCallback(() => {
    api.get('/notifications')
      .then(res => {
        setNotifications(res.data.notifications || [])
        setUnreadCount(res.data.unread_count || 0)
      })
      .catch(() => {})
  }, [])

  const markRead = useCallback(async (id) => {
    try {
      await api.post(`/notifications/${id}/read`)
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch {}
  }, [])

  useEffect(() => {
    refresh()
    // ponytail: 30s poll, switch to SSE/websocket if notification volume matters
    intervalRef.current = setInterval(refresh, 30000)
    return () => clearInterval(intervalRef.current)
  }, [refresh])

  return { notifications, unreadCount, markRead, refresh }
}
