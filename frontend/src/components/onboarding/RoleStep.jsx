import { useState } from 'react'
import { Briefcase } from 'lucide-react'
import api from '../../lib/api'

export default function RoleStep({ onNext }) {
  const [role, setRole] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!role.trim()) return
    setSaving(true)
    setError('')
    try {
      await api.post('/onboarding/role', { search_role: role.trim() })
      onNext()
    } catch (err) {
      const msg = err.response
        ? (err.response.data?.detail || `Server error (${err.response.status})`)
        : 'Could not connect to server — is the backend running?'
      setError(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="w-10 h-10 rounded-xl bg-brand-light flex items-center justify-center mb-4">
        <Briefcase className="w-5 h-5 text-brand" />
      </div>
      <h2 className="text-lg font-bold text-brand-dark">What role are you looking for?</h2>
      <p className="mt-1 text-sm text-text-secondary">
        We'll use this to find matching jobs and tailor recruiter emails.
      </p>
      <input
        type="text"
        value={role}
        onChange={e => { setRole(e.target.value); setError('') }}
        placeholder="e.g., AI Engineer, Frontend Developer"
        className="mt-4 w-full h-12 px-4 border border-border-subtle rounded-xl text-sm focus:ring-2 focus:ring-brand focus:border-brand outline-none transition"
        autoFocus
      />
      {error && (
        <p className="mt-2 text-sm text-error">{error}</p>
      )}
      <button
        type="submit"
        disabled={!role.trim() || saving}
        className="mt-6 w-full h-12 bg-brand text-white font-semibold rounded-xl hover:bg-brand-hover transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        {saving ? 'Saving...' : 'Continue'}
      </button>
    </form>
  )
}
