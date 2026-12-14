import { useState, useEffect } from 'react'
import { FileText, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react'
import api from '../../lib/api'

const METHOD_LABEL = {
  direct_link: 'Direct Link',
  form_fill: 'AI Form Fill',
  email: 'Email Outreach',
}

const STATUS_CONFIG = {
  pending: { label: 'Pending', cls: 'bg-surface text-text-secondary' },
  in_progress: { label: 'In Progress', cls: 'bg-amber-50 text-amber-600' },
  completed: { label: 'Completed', cls: 'bg-emerald-50 text-emerald-600' },
  failed: { label: 'Failed', cls: 'bg-red-50 text-red-600' },
}

export default function JobApplicationsTab() {
  const [apps, setApps] = useState([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const perPage = 20

  useEffect(() => {
    setLoading(true)
    api.get('/dashboard/applications', { params: { page, per_page: perPage } })
      .then(r => {
        const data = Array.isArray(r.data) ? r.data : r.data?.applications || []
        setApps(data)
        setTotal(r.data?.total ?? data.length)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [page])

  const totalPages = Math.ceil(total / perPage) || 1

  if (loading && !apps.length) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map(i => <div key={i} className="h-12 bg-surface rounded-lg animate-pulse" />)}
      </div>
    )
  }

  if (!apps.length) {
    return (
      <div className="text-center py-12">
        <FileText className="w-10 h-10 text-text-tertiary mx-auto mb-3" />
        <p className="text-sm font-semibold text-text-secondary">No applications yet</p>
        <p className="text-xs text-text-tertiary mt-1">Apply to jobs from the Jobs page — they'll be tracked here</p>
      </div>
    )
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border-subtle">
              <th className="px-4 py-2.5 text-[10px] font-bold text-text-tertiary uppercase tracking-wider">#</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-text-tertiary uppercase tracking-wider">Job Title</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-text-tertiary uppercase tracking-wider">Company</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-text-tertiary uppercase tracking-wider">Method</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-text-tertiary uppercase tracking-wider">Status</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-text-tertiary uppercase tracking-wider">Applied</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {apps.map((a, i) => {
              const cfg = STATUS_CONFIG[a.status] || STATUS_CONFIG.pending
              return (
                <tr key={a.id} className="hover:bg-surface/50 transition text-xs">
                  <td className="px-4 py-2.5 text-text-tertiary font-mono">{(page - 1) * perPage + i + 1}</td>
                  <td className="px-4 py-2.5 font-semibold text-brand-dark whitespace-nowrap max-w-[250px] truncate">
                    {a.job_title || '—'}
                  </td>
                  <td className="px-4 py-2.5 text-text-secondary whitespace-nowrap">{a.company || '—'}</td>
                  <td className="px-4 py-2.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide bg-brand-light text-brand">
                      {METHOD_LABEL[a.method] || a.method}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide ${cfg.cls}`}>
                      {cfg.label}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-text-tertiary whitespace-nowrap">
                    {a.created_at ? new Date(a.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-5 py-3 border-t border-border-subtle bg-surface/30">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-border-subtle rounded-lg disabled:opacity-40 hover:bg-white transition cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Previous
          </button>
          <span className="text-xs text-text-secondary font-medium">Page {page} of {totalPages}</span>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-border-subtle rounded-lg disabled:opacity-40 hover:bg-white transition cursor-pointer"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}
