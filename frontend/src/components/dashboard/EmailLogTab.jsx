import { useState, useEffect } from 'react'
import { Inbox, Mail, ChevronLeft, ChevronRight, ChevronDown, X, Eye } from 'lucide-react'
import api from '../../lib/api'

const STATUS_CONFIG = {
  pending: { label: 'Pending', cls: 'bg-surface text-text-secondary' },
  sent: { label: 'Delivered', cls: 'bg-blue-50 text-blue-600' },
  delivered: { label: 'Delivered', cls: 'bg-blue-50 text-blue-600' },
  opened: { label: 'Opened', cls: 'bg-amber-50 text-amber-600' },
  bounced: { label: 'Bounced', cls: 'bg-error/10 text-error' },
  replied: { label: 'Replied', cls: 'bg-emerald-50 text-emerald-600' },
}

function StatusPill({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide ${cfg.cls}`}>
      {cfg.label}
    </span>
  )
}

function getInitials(name) {
  if (!name) return '??'
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

const SOURCE_LABEL = { feature_1: 'Job Apply', feature_2: 'Recruiter' }

export default function EmailLogTab() {
  const [emails, setEmails] = useState([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [status, setStatus] = useState('')
  const [view, setView] = useState('inbox') // 'inbox' or 'spreadsheet'
  const [expandedId, setExpandedId] = useState(null)
  const perPage = 20

  useEffect(() => {
    const params = new URLSearchParams({ page, per_page: perPage })
    if (status) params.set('status', status)
    api.get(`/dashboard/emails?${params}`)
      .then(res => {
        const data = res.data
        setEmails(data?.emails || (Array.isArray(data) ? data : []))
        setTotal(data?.total ?? (Array.isArray(data) ? data.length : 0))
      })
      .catch(() => setEmails([]))
  }, [page, status])

  if (!emails.length && page === 1) {
    return (
      <div className="text-center py-16 bg-white rounded-2xl border border-border-subtle">
        <Inbox className="w-10 h-10 text-text-tertiary mx-auto mb-3" />
        <p className="text-text-secondary font-medium">No emails sent yet</p>
        <p className="text-xs text-text-tertiary mt-1">Start by browsing recruiters and sending outreach</p>
      </div>
    )
  }

  return (
    <div>
      {/* Controls */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <select
            value={status}
            onChange={e => { setStatus(e.target.value); setPage(1) }}
            className="h-9 px-3 border border-border-subtle rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand cursor-pointer"
          >
            <option value="">All statuses</option>
            {Object.entries(STATUS_CONFIG).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
          <span className="text-xs text-text-tertiary">{total} email{total !== 1 ? 's' : ''}</span>
        </div>
        <div className="flex items-center gap-1 bg-surface rounded-lg p-0.5">
          <button
            onClick={() => setView('inbox')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition cursor-pointer ${view === 'inbox' ? 'bg-white shadow-sm text-brand-dark' : 'text-text-tertiary hover:text-text-secondary'}`}
          >
            <Mail className="w-3.5 h-3.5 inline mr-1" />Inbox
          </button>
          <button
            onClick={() => setView('spreadsheet')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition cursor-pointer ${view === 'spreadsheet' ? 'bg-white shadow-sm text-brand-dark' : 'text-text-tertiary hover:text-text-secondary'}`}
          >
            <Eye className="w-3.5 h-3.5 inline mr-1" />Spreadsheet
          </button>
        </div>
      </div>

      {/* Inbox View (Gmail-like) */}
      {view === 'inbox' && (
        <div className="bg-white rounded-2xl border border-border-subtle overflow-hidden divide-y divide-border-subtle">
          {emails.map(e => {
            const isExpanded = expandedId === e.id
            return (
              <div key={e.id}>
                <button
                  onClick={() => setExpandedId(isExpanded ? null : e.id)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-surface/50 transition text-left cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-full bg-brand-light flex items-center justify-center shrink-0">
                    <span className="text-[10px] font-bold text-brand">
                      {getInitials(e.recruiter_name)}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-brand-dark truncate">
                        {e.recruiter_name || e.recruiter_email}
                      </p>
                      <StatusPill status={e.status} />
                    </div>
                    <p className="text-xs text-text-secondary truncate font-medium">{e.subject || 'No subject'}</p>
                  </div>
                  <div className="text-right shrink-0 flex items-center gap-2">
                    <div className="hidden sm:block">
                      <p className="text-[10px] text-text-tertiary">{SOURCE_LABEL[e.source] || ''}</p>
                      <p className="text-[10px] text-text-tertiary">
                        {e.sent_at ? new Date(e.sent_at).toLocaleDateString() : '—'}
                      </p>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-text-tertiary transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                  </div>
                </button>

                {/* Expanded email content */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-0 bg-surface/30">
                    <div className="ml-12 p-4 bg-white rounded-xl border border-border-subtle">
                      <div className="flex items-center justify-between mb-3 text-xs text-text-tertiary">
                        <span>To: {e.recruiter_email || e.recipient_email}</span>
                        <span>{e.sent_at ? new Date(e.sent_at).toLocaleString() : ''}</span>
                      </div>
                      <p className="text-sm font-semibold text-brand-dark mb-2">{e.subject || 'No subject'}</p>
                      <div className="text-sm text-text-secondary whitespace-pre-wrap leading-relaxed">
                        {e.body || e.email_body || 'Email content not available. The email was sent via AI agent.'}
                      </div>
                      {e.replied_at && (
                        <div className="mt-3 pt-3 border-t border-border-subtle">
                          <p className="text-xs text-success font-semibold">
                            Replied on {new Date(e.replied_at).toLocaleString()}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Spreadsheet View */}
      {view === 'spreadsheet' && (
        <div className="overflow-x-auto bg-white rounded-2xl border border-border-subtle">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-text-tertiary border-b border-border-subtle bg-surface">
                <th className="px-4 py-2.5 font-semibold text-[10px] uppercase tracking-wider">Recruiter</th>
                <th className="px-4 py-2.5 font-semibold text-[10px] uppercase tracking-wider">Email</th>
                <th className="px-4 py-2.5 font-semibold text-[10px] uppercase tracking-wider">Company</th>
                <th className="px-4 py-2.5 font-semibold text-[10px] uppercase tracking-wider">Subject</th>
                <th className="px-4 py-2.5 font-semibold text-[10px] uppercase tracking-wider">Status</th>
                <th className="px-4 py-2.5 font-semibold text-[10px] uppercase tracking-wider">Sent</th>
                <th className="px-4 py-2.5 font-semibold text-[10px] uppercase tracking-wider">Replied</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {emails.map(e => (
                <tr key={e.id} className="hover:bg-surface/50 transition">
                  <td className="px-4 py-2.5 font-medium text-brand-dark whitespace-nowrap">{e.recruiter_name || '—'}</td>
                  <td className="px-4 py-2.5 text-text-tertiary text-xs">{e.recruiter_email || e.recipient_email}</td>
                  <td className="px-4 py-2.5 text-text-secondary">{e.company || '—'}</td>
                  <td className="px-4 py-2.5 text-text-secondary max-w-[200px] truncate">{e.subject || '—'}</td>
                  <td className="px-4 py-2.5"><StatusPill status={e.status} /></td>
                  <td className="px-4 py-2.5 text-text-tertiary text-xs whitespace-nowrap">
                    {e.sent_at ? new Date(e.sent_at).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-text-tertiary text-xs whitespace-nowrap">
                    {e.replied_at ? new Date(e.replied_at).toLocaleDateString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {total > perPage && (
        <div className="mt-4 flex items-center justify-between">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="flex items-center gap-1 px-4 py-2 text-sm font-medium border border-border-subtle rounded-xl disabled:opacity-40 hover:bg-surface transition cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>
          <span className="text-sm text-text-secondary font-medium">Page {page} of {Math.ceil(total / perPage)}</span>
          <button
            onClick={() => setPage(p => p + 1)}
            disabled={emails.length < perPage}
            className="flex items-center gap-1 px-4 py-2 text-sm font-medium border border-border-subtle rounded-xl disabled:opacity-40 hover:bg-surface transition cursor-pointer"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  )
}
