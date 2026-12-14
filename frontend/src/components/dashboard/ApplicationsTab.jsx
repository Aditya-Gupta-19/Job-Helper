import { useState, useEffect } from 'react'
import { FileText } from 'lucide-react'
import api from '../../lib/api'

const METHOD_BADGE = {
  direct_link: { label: 'Link', cls: 'bg-surface text-text-secondary' },
  form_fill: { label: 'AI Form', cls: 'bg-purple-50 text-purple-700' },
  email: { label: 'Email', cls: 'bg-emerald-50 text-emerald-700' },
}

const STATUS_COLORS = {
  pending: 'bg-warning/10 text-warning',
  in_progress: 'bg-brand-light text-brand',
  completed: 'bg-success/10 text-success',
  failed: 'bg-error/10 text-error',
}

export default function ApplicationsTab() {
  const [apps, setApps] = useState([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const perPage = 20

  useEffect(() => {
    api.get(`/dashboard/applications?page=${page}&per_page=${perPage}`)
      .then(res => {
        const data = Array.isArray(res.data) ? res.data : res.data.applications || []
        setApps(data)
        setTotal(res.data.total ?? data.length)
      })
      .catch(() => setApps([]))
  }, [page])

  if (!apps.length && page === 1) {
    return (
      <div className="text-center py-16 bg-white rounded-2xl border border-border-subtle">
        <FileText className="w-10 h-10 text-text-tertiary mx-auto mb-3" />
        <p className="text-text-secondary font-medium">No applications yet</p>
      </div>
    )
  }

  return (
    <div>
      <div className="overflow-x-auto bg-white rounded-2xl border border-border-subtle">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-text-tertiary border-b border-border-subtle bg-surface">
              <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider">Job</th>
              <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider">Company</th>
              <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider">Method</th>
              <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider">Status</th>
              <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {apps.map(a => {
              const mb = METHOD_BADGE[a.method] || { label: a.method, cls: 'bg-surface text-text-secondary' }
              return (
                <tr key={a.id} className="hover:bg-surface/50 transition">
                  <td className="px-4 py-3 font-semibold text-brand-dark max-w-[200px] truncate">{a.job_title}</td>
                  <td className="px-4 py-3 text-text-secondary">{a.company || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${mb.cls}`}>{mb.label}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLORS[a.status] || 'bg-surface text-text-secondary'}`}>
                      {a.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-text-tertiary whitespace-nowrap">
                    {new Date(a.created_at).toLocaleDateString()}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {total > perPage && (
        <div className="mt-4 flex items-center justify-between">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 text-sm font-medium border border-border-subtle rounded-xl disabled:opacity-40 hover:bg-surface transition cursor-pointer"
          >
            Previous
          </button>
          <span className="text-sm text-text-secondary font-medium">Page {page}</span>
          <button
            onClick={() => setPage(p => p + 1)}
            disabled={apps.length < perPage}
            className="px-4 py-2 text-sm font-medium border border-border-subtle rounded-xl disabled:opacity-40 hover:bg-surface transition cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}
