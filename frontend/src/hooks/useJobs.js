import { useState, useEffect, useCallback } from 'react'
import api from '../lib/api'

export function useJobs() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')

  const fetchJobs = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/jobs', { params: { q: search, page, per_page: 20 } })
      setJobs(res.data.jobs || [])
      setTotal(res.data.total || 0)
    } catch {
      setJobs([])
    } finally {
      setLoading(false)
    }
  }, [search, page])

  useEffect(() => { fetchJobs() }, [fetchJobs])

  return { jobs, loading, total, page, setPage, search, setSearch, refetch: fetchJobs }
}
