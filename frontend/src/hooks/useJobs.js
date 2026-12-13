import { useState, useEffect } from 'react'
import api from '../lib/api'

export function useJobs(search = '') {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api.get('/jobs', { params: { q: search } })
      .then(res => setJobs(res.data))
      .catch(() => setJobs([]))
      .finally(() => setLoading(false))
  }, [search])

  return { jobs, loading }
}
