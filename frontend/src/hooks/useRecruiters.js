import { useState, useEffect, useCallback } from 'react'
import api from '../lib/api'

export function useRecruiters() {
  const [recruiters, setRecruiters] = useState([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')

  const fetchRecruiters = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/recruiters', { params: { search, page, per_page: 20 } })
      setRecruiters(res.data.recruiters || [])
      setTotal(res.data.total || 0)
    } catch {
      setRecruiters([])
    } finally {
      setLoading(false)
    }
  }, [search, page])

  useEffect(() => { fetchRecruiters() }, [fetchRecruiters])

  return { recruiters, loading, total, page, setPage, search, setSearch, refetch: fetchRecruiters }
}
