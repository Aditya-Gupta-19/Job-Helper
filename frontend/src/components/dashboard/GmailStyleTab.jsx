import { useState, useEffect } from 'react'
import { Mail, ChevronDown, ChevronUp, Paperclip } from 'lucide-react'
import api from '../../lib/api'

const STATUS_DOT = {
  sent: 'bg-blue-400',
  delivered: 'bg-blue-400',
  opened: 'bg-amber-400',
  bounced: 'bg-red-400',
  replied: 'bg-emerald-400',
  pending: 'bg-gray-300',
}

function EmailCard({ email }) {
  const [open, setOpen] = useState(false)
  const dot = STATUS_DOT[email.status] || STATUS_DOT.pending
  const time = email.sent_at
    ? new Date(email.sent_at).toLocaleString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
    : ''
  const date = email.sent_at
    ? new Date(email.sent_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    : ''

  return (
    <div className="border border-border-subtle rounded-xl bg-white hover:shadow-sm transition overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left cursor-pointer"
      >
        <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${dot}`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-brand-dark truncate">
              {email.recruiter_name || email.recruiter_email}
            </span>
            {email.company && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface text-text-tertiary font-medium">
                {email.company}
              </span>
            )}
          </div>
          <p className="text-xs text-text-secondary truncate mt-0.5">
            {email.subject || '(No subject)'}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] text-text-tertiary whitespace-nowrap">{date} {time}</span>
          {open ? <ChevronUp className="w-4 h-4 text-text-tertiary" /> : <ChevronDown className="w-4 h-4 text-text-tertiary" />}
        </div>
      </button>

      {open && (
        <div className="px-4 pb-4 border-t border-border-subtle">
          <div className="mt-3 flex items-center gap-4 text-[11px] text-text-tertiary">
            <span>To: <span className="text-text-secondary">{email.recruiter_email}</span></span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
              email.status === 'replied' ? 'bg-emerald-50 text-emerald-600' :
              email.status === 'opened' ? 'bg-amber-50 text-amber-600' :
              email.status === 'bounced' ? 'bg-red-50 text-red-600' :
              'bg-blue-50 text-blue-600'
            }`}>
              {email.status}
            </span>
          </div>
          <div className="mt-3 p-3 bg-surface/50 rounded-lg text-sm text-text-secondary leading-relaxed whitespace-pre-wrap">
            {email.body || '(No content available)'}
          </div>
        </div>
      )}
    </div>
  )
}

export default function GmailStyleTab() {
  const [emails, setEmails] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard/emails', { params: { page: 1, per_page: 100 } })
      .then(r => {
        const all = r.data?.emails || []
        const today = new Date().toDateString()
        setEmails(all.filter(e => e.sent_at && new Date(e.sent_at).toDateString() === today))
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-16 bg-surface rounded-xl animate-pulse" />
        ))}
      </div>
    )
  }

  if (!emails.length) {
    return (
      <div className="text-center py-12">
        <Mail className="w-10 h-10 text-text-tertiary mx-auto mb-3" />
        <p className="text-sm font-semibold text-text-secondary">No emails sent today</p>
        <p className="text-xs text-text-tertiary mt-1">Emails you send via automation will appear here in real time</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider">
          Today — {emails.length} email{emails.length !== 1 ? 's' : ''} sent
        </p>
      </div>
      {emails.map(e => <EmailCard key={e.id} email={e} />)}
    </div>
  )
}
