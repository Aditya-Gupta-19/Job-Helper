import { useState, useEffect } from 'react'
import api from '../lib/api'

export function useRecruiters(page = 1) {
  const [recruiters, setRecruiters] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api.get('/recruiters', { params: { page } })
      .then(res => setRecruiters(res.data))
      .catch(() => setRecruiters([]))
      .finally(() => setLoading(false))
  }, [page])

  return { recruiters, loading }
}
