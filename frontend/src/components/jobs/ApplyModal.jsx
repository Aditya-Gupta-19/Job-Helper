import { ExternalLink, X } from 'lucide-react'
import api from '../../lib/api'

export default function ApplyModal({ job, isOpen, onClose }) {
  if (!isOpen || !job) return null

  const handleApply = async () => {
    window.open(job.url, '_blank')
    try { await api.post(`/jobs/${job.id}/apply-link`) } catch {}
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/40 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4 animate-fade-in-up" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-4">
          <h2 className="text-lg font-bold text-brand-dark">Apply to this job?</h2>
          <button onClick={onClose} className="p-1 text-text-tertiary hover:text-brand-dark transition cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 bg-surface rounded-xl">
          <p className="font-semibold text-brand-dark">{job.title}</p>
          {job.company && <p className="text-sm text-text-secondary mt-0.5">{job.company}</p>}
        </div>
        <div className="mt-6 flex gap-3">
          <button
            onClick={handleApply}
            className="flex-1 flex items-center justify-center gap-2 h-11 bg-brand text-white text-sm font-semibold rounded-xl hover:bg-brand-hover transition cursor-pointer"
          >
            Apply on Website <ExternalLink className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="h-11 px-4 text-sm text-text-secondary border border-border-subtle rounded-xl hover:bg-surface transition cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
