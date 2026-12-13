import { useState, useEffect } from 'react'
import api from '../lib/api'

export function useNotifications() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    api.get('/notifications')
      .then(res => {
        setNotifications(res.data)
        setUnreadCount(res.data.filter(n => !n.is_read).length)
      })
      .catch(() => {})
  }, [])

  return { notifications, unreadCount }
}
