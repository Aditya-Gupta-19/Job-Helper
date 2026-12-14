import { useState } from 'react'
import RecruiterCard, { RankBadge } from './RecruiterCard'
import { Copy, Check, Mail } from 'lucide-react'

function CopyBtn({ email }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard.writeText(email)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <button onClick={copy} className="text-text-tertiary hover:text-brand transition cursor-pointer" title="Copy email">
      {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
    </button>
  )
}

export default function RecruiterList({ recruiters, onEmail }) {
  return (
    <>
      {/* Desktop table */}
      <div className="hidden sm:block overflow-x-auto bg-white rounded-2xl border border-border-subtle">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-surface border-b border-border-subtle">
              <th className="px-4 py-3 text-xs font-semibold text-text-tertiary uppercase tracking-wider">Rank</th>
              <th className="px-4 py-3 text-xs font-semibold text-text-tertiary uppercase tracking-wider">Name</th>
              <th className="px-4 py-3 text-xs font-semibold text-text-tertiary uppercase tracking-wider">Company</th>
              <th className="px-4 py-3 text-xs font-semibold text-text-tertiary uppercase tracking-wider">Email</th>
              <th className="px-4 py-3 text-xs font-semibold text-text-tertiary uppercase tracking-wider">Responses</th>
              <th className="px-4 py-3 text-xs font-semibold text-text-tertiary uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {recruiters.map(r => (
              <tr key={r.id} className="hover:bg-surface/50 transition">
                <td className="px-4 py-3"><RankBadge score={r.rank_score} /></td>
                <td className="px-4 py-3 text-sm font-semibold text-brand-dark">{r.name || '—'}</td>
                <td className="px-4 py-3 text-sm text-text-secondary">{r.company || '—'}</td>
                <td className="px-4 py-3 text-sm text-text-secondary">
                  <span className="flex items-center gap-2">
                    <span className="truncate max-w-[200px]">{r.email}</span>
                    <CopyBtn email={r.email} />
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-text-secondary">{r.response_count}</td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => onEmail?.(r)}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-brand text-white hover:bg-brand-hover transition cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" /> Email
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="sm:hidden grid gap-3">
        {recruiters.map(r => (
          <RecruiterCard key={r.id} recruiter={r} onEmail={onEmail} />
        ))}
      </div>
    </>
  )
}
