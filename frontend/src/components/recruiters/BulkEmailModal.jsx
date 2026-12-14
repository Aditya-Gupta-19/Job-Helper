import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X, Send, Loader2, Eye, Paperclip, CheckCircle, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react'
import { useAuthContext } from '../../context/AuthContext'
import api from '../../lib/api'

export default function BulkEmailModal({ isOpen, onClose, count }) {
  const { settings } = useAuthContext()
  const [recruiters, setRecruiters] = useState([])
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState(null)
  const [showList, setShowList] = useState(false)

  useEffect(() => {
    if (!isOpen) {
      setRecruiters([])
      setResult(null)
      setShowList(false)
      return
    }
    setLoading(true)
    api.get(`/recruiters/bulk-email/preview?count=${count}`)
      .then(r => setRecruiters(r.data.recruiters))
      .catch(() => setRecruiters([]))
      .finally(() => setLoading(false))
  }, [isOpen, count])

  if (!isOpen) return null

  const handleSend = async () => {
    setSending(true)
    try {
      const { data } = await api.post('/recruiters/bulk-email/send', { count })
      setResult(data)
    } catch (e) {
      setResult({ error: e.response?.data?.detail || 'Failed to send emails' })
    } finally {
      setSending(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 animate-fade-in-up">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 max-h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle">
          <div>
            <h2 className="text-base font-bold text-brand-dark">Bulk Email Automation</h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Send to top {count} un-emailed recruiter{count !== 1 ? 's' : ''}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-surface rounded-lg transition cursor-pointer">
            <X className="w-4 h-4 text-text-tertiary" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-5 space-y-4">
          {/* Template preview */}
          <div>
            <label className="text-[10px] font-bold text-text-tertiary uppercase tracking-wider">Email Template</label>
            <div className="mt-1 p-3 bg-surface rounded-lg border border-border-subtle text-xs text-text-secondary whitespace-pre-wrap leading-relaxed max-h-32 overflow-y-auto">
              {settings?.email_template || 'Default template will be used. Configure in Settings.'}
            </div>
          </div>

          {/* Resume */}
          <div>
            <label className="text-[10px] font-bold text-text-tertiary uppercase tracking-wider">Resume</label>
            <div className="mt-1 p-3 bg-surface rounded-lg border border-border-subtle">
              {settings?.resume_url ? (
                <div className="flex items-center gap-2">
                  <Paperclip className="w-3.5 h-3.5 text-brand shrink-0" />
                  <span className="text-xs text-text-secondary flex-1">resume.pdf — will be attached</span>
                  <a
                    href={settings.resume_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-[10px] font-bold text-brand hover:underline"
                  >
                    <Eye className="w-3 h-3" /> View
                  </a>
                </div>
              ) : (
                <p className="text-[10px] text-warning font-medium">No resume uploaded. Emails will be sent without attachment.</p>
              )}
            </div>
          </div>

          {/* Recruiter list */}
          <div>
            <button
              onClick={() => setShowList(l => !l)}
              className="flex items-center gap-1 text-[10px] font-bold text-text-tertiary uppercase tracking-wider cursor-pointer hover:text-brand transition"
            >
              Recipients ({loading ? '...' : recruiters.length})
              {showList ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
            {showList && (
              <div className="mt-1 border border-border-subtle rounded-lg divide-y divide-border-subtle max-h-48 overflow-y-auto">
                {loading ? (
                  <div className="p-3 text-center text-xs text-text-tertiary">Loading...</div>
                ) : recruiters.length === 0 ? (
                  <div className="p-3 text-center text-xs text-warning">No un-emailed recruiters found.</div>
                ) : recruiters.map(r => (
                  <div key={r.id} className="flex items-center gap-2 px-3 py-2">
                    <div className="w-6 h-6 rounded-full bg-brand-light flex items-center justify-center shrink-0">
                      <span className="text-[8px] font-bold text-brand">{(r.name || '??').slice(0, 2).toUpperCase()}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-brand-dark truncate">{r.name || 'Unknown'}</p>
                      <p className="text-[10px] text-text-tertiary truncate">{r.email} · {r.company || ''}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Result */}
          {result && (
            <div className={`p-3 rounded-lg border ${result.error ? 'bg-error/5 border-error/20' : 'bg-success/5 border-success/20'}`}>
              {result.error ? (
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-error shrink-0" />
                  <p className="text-xs text-error font-medium">{result.error}</p>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-success shrink-0" />
                  <p className="text-xs text-success font-medium">
                    {result.sent} of {result.total} emails queued successfully!
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-border-subtle flex items-center gap-3">
          {!result ? (
            <>
              <button
                onClick={handleSend}
                disabled={sending || loading || recruiters.length === 0}
                className="flex-1 flex items-center justify-center gap-2 h-10 bg-brand text-white text-sm font-semibold rounded-xl hover:bg-brand-hover disabled:opacity-50 transition cursor-pointer"
              >
                {sending ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</>
                ) : (
                  <><Send className="w-4 h-4" /> Send to {recruiters.length} Recruiter{recruiters.length !== 1 ? 's' : ''}</>
                )}
              </button>
              <button
                onClick={onClose}
                className="h-10 px-4 border border-border-subtle text-sm font-medium text-text-secondary rounded-xl hover:bg-surface transition cursor-pointer"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              onClick={onClose}
              className="flex-1 h-10 bg-brand text-white text-sm font-semibold rounded-xl hover:bg-brand-hover transition cursor-pointer"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}
