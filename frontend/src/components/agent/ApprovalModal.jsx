import { useState } from 'react'
import { X, Send, FileEdit } from 'lucide-react'
import api from '../../lib/api'

export default function ApprovalModal({ run, onApprove, onCancel }) {
  const [autoApprove, setAutoApprove] = useState(false)
  const [loading, setLoading] = useState(false)

  if (!run || run.status !== 'pending') return null

  const ctx = run.context || {}
  const isEmail = run.tool_type === 'gmail_sender'

  const handleApprove = async () => {
    setLoading(true)
    try {
      if (autoApprove) {
        try { await api.put('/settings/approval', { approval_pref: 'auto' }) } catch {}
      }
      await onApprove(run.id)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/40 backdrop-blur-sm" onClick={() => onCancel(run.id)}>
      <div
        className="bg-white rounded-2xl shadow-xl max-w-md w-full mx-4 p-6 animate-fade-in-up"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-4">
          <h3 className="text-lg font-bold text-brand-dark flex items-center gap-2">
            {isEmail ? <><Send className="w-5 h-5 text-brand" /> Send Email?</> : <><FileEdit className="w-5 h-5 text-brand" /> Fill Application?</>}
          </h3>
          <button onClick={() => onCancel(run.id)} className="p-1 text-text-tertiary hover:text-brand-dark transition cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2 text-sm">
          {isEmail ? (
            <div className="bg-surface rounded-xl p-4 space-y-1">
              <p><span className="text-text-tertiary">To:</span> {ctx.recruiter_name && <span className="font-semibold">{ctx.recruiter_name} </span>}&lt;{ctx.recruiter_email || ctx.to_email || '—'}&gt;</p>
              {ctx.subject && <p><span className="text-text-tertiary">Subject:</span> {ctx.subject}</p>}
              {ctx.job_title && <p><span className="text-text-tertiary">Re:</span> {ctx.job_title}{ctx.company && ` at ${ctx.company}`}</p>}
              {ctx.body_preview && <p className="mt-2 text-text-secondary whitespace-pre-line line-clamp-4">{ctx.body_preview}</p>}
            </div>
          ) : (
            <div className="bg-surface rounded-xl p-4 space-y-1">
              <p><span className="text-text-tertiary">URL:</span> <span className="break-all text-brand">{ctx.job_url || '—'}</span></p>
              {ctx.job_title && <p><span className="text-text-tertiary">Job:</span> {ctx.job_title}</p>}
              <p className="text-text-tertiary text-xs mt-2">The AI agent will navigate to this page and fill out the form using your resume.</p>
            </div>
          )}
        </div>

        <label className="mt-4 flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
          <input
            type="checkbox"
            checked={autoApprove}
            onChange={e => setAutoApprove(e.target.checked)}
            className="rounded border-border-subtle accent-brand"
          />
          Always auto-approve in the future
        </label>

        <div className="mt-5 flex gap-3">
          <button
            onClick={handleApprove}
            disabled={loading}
            className="flex-1 h-11 bg-success text-white text-sm font-semibold rounded-xl hover:bg-success/90 disabled:opacity-50 transition cursor-pointer"
          >
            {loading ? 'Processing...' : isEmail ? 'Approve & Send' : 'Approve & Fill'}
          </button>
          <button
            onClick={() => onCancel(run.id)}
            className="h-11 px-4 border border-border-subtle text-sm text-text-secondary rounded-xl hover:bg-surface transition cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
