import { useState, useRef, useCallback } from 'react'
import api from '../lib/api'

const TERMINAL = ['completed', 'failed', 'cancelled']

export function useAgent() {
  const [activeRun, setActiveRun] = useState(null)
  const intervalRef = useRef(null)

  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const startPolling = useCallback((runId) => {
    stopPolling()
    intervalRef.current = setInterval(async () => {
      try {
        const { data } = await api.get(`/agent/run/${runId}`)
        setActiveRun(data)
        if (TERMINAL.includes(data.status)) stopPolling()
      } catch {
        stopPolling()
      }
    }, 2000)
  }, [stopPolling])

  const startRun = useCallback(async (toolType, context) => {
    const { data } = await api.post('/agent/run', { tool_type: toolType, context })
    setActiveRun(data)
    if (!TERMINAL.includes(data.status)) startPolling(data.id)
    return data
  }, [startPolling])

  const approveRun = useCallback(async (runId) => {
    const { data } = await api.post(`/agent/run/${runId}/approve`)
    setActiveRun(data)
    if (!TERMINAL.includes(data.status)) startPolling(data.id)
    return data
  }, [startPolling])

  const cancelRun = useCallback(async (runId) => {
    stopPolling()
    const { data } = await api.post(`/agent/run/${runId}/cancel`)
    setActiveRun(data)
    return data
  }, [stopPolling])

  const submitFields = useCallback(async (runId, fields) => {
    const { data } = await api.post(`/agent/run/${runId}/fields`, { fields })
    setActiveRun(data)
    if (!TERMINAL.includes(data.status)) startPolling(data.id)
    return data
  }, [startPolling])

  const reset = useCallback(() => {
    stopPolling()
    setActiveRun(null)
  }, [stopPolling])

  return { activeRun, startRun, approveRun, cancelRun, submitFields, startPolling, stopPolling, reset }
}
