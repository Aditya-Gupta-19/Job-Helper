import { useState } from 'react'
import { X, AlertCircle } from 'lucide-react'

export default function MissingFieldsModal({ run, onSubmit, onCancel }) {
  const missingFields = run?.context?.missing_fields || []
  const [values, setValues] = useState({})
  const [loading, setLoading] = useState(false)

  if (!run || missingFields.length === 0) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await onSubmit(run.id, values)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/40 backdrop-blur-sm" onClick={() => onCancel(run.id)}>
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full mx-4 p-6 animate-fade-in-up" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-4">
          <h3 className="text-lg font-bold text-brand-dark flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-warning" /> Additional Info Needed
          </h3>
          <button onClick={() => onCancel(run.id)} className="p-1 text-text-tertiary hover:text-brand-dark transition cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-sm text-text-secondary mb-4">The agent needs these fields to continue:</p>

        <form onSubmit={handleSubmit} className="space-y-3">
          {missingFields.map(field => (
            <div key={field}>
              <label className="block text-sm font-semibold text-brand-dark capitalize mb-1">
                {field.replace(/_/g, ' ')}
              </label>
              <input
                type="text"
                required
                value={values[field] || ''}
                onChange={e => setValues(v => ({ ...v, [field]: e.target.value }))}
                className="w-full h-11 px-4 border border-border-subtle rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand transition"
              />
            </div>
          ))}

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 h-11 bg-brand text-white text-sm font-semibold rounded-xl hover:bg-brand-hover disabled:opacity-50 transition cursor-pointer"
            >
              {loading ? 'Submitting...' : 'Submit'}
            </button>
            <button
              type="button"
              onClick={() => onCancel(run.id)}
              className="h-11 px-4 border border-border-subtle text-sm text-text-secondary rounded-xl hover:bg-surface transition cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
