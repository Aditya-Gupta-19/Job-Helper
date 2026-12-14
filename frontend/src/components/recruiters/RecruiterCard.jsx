import { useState } from 'react'
import { Copy, Check, Mail, ExternalLink } from 'lucide-react'

function RankBadge({ score }) {
  if (score >= 8) return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-success/10 text-success">Top</span>
  if (score >= 6) return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-light text-brand">Active</span>
  if (score > 0) return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-surface text-text-secondary">New</span>
  return null
}

export { RankBadge }

const avatarColors = [
  'bg-brand-light text-brand',
  'bg-emerald-50 text-emerald-600',
  'bg-purple-50 text-purple-600',
  'bg-amber-50 text-amber-600',
  'bg-rose-50 text-rose-600',
  'bg-cyan-50 text-cyan-600',
]

function getInitials(name) {
  if (!name) return '??'
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

export default function RecruiterCard({ recruiter, onEmail }) {
  const [copied, setCopied] = useState(false)

  const copyEmail = () => {
    navigator.clipboard.writeText(recruiter.email)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const initials = getInitials(recruiter.name)
  const colorIdx = (recruiter.name || '').length % avatarColors.length
  const avatarCls = avatarColors[colorIdx]

  return (
    <div className="bg-white rounded-2xl border border-border-subtle p-4 hover:border-brand/30 hover:shadow-md hover:shadow-brand/5 transition-all duration-200">
      <div className="flex items-start gap-3 mb-3">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${avatarCls}`}>
          <span className="text-xs font-bold">{initials}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-brand-dark text-sm truncate">{recruiter.name || 'Unknown'}</p>
            <RankBadge score={recruiter.rank_score} />
          </div>
          <p className="text-xs text-text-secondary truncate">{recruiter.company || '—'}</p>
          {recruiter.title && (
            <p className="text-[10px] text-text-tertiary truncate mt-0.5">{recruiter.title}</p>
          )}
        </div>
      </div>
      <p className="text-xs text-text-tertiary truncate mb-3">{recruiter.email}</p>

      {recruiter.category && (
        <div className="mb-3">
          <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-surface text-text-secondary">
            {recruiter.category}
          </span>
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          onClick={copyEmail}
          className="flex-1 flex items-center justify-center gap-1.5 text-xs h-8 rounded-lg border border-border-subtle text-brand-dark hover:bg-surface transition cursor-pointer"
        >
          {copied ? <><Check className="w-3 h-3 text-success" /> Copied</> : <><Copy className="w-3 h-3" /> Copy</>}
        </button>
        <button
          onClick={() => onEmail?.(recruiter)}
          className="flex-1 flex items-center justify-center gap-1.5 text-xs h-8 rounded-lg bg-brand text-white hover:bg-brand-hover transition cursor-pointer"
        >
          <Mail className="w-3 h-3" /> Email
        </button>
        {recruiter.linkedin_url && (
          <a
            href={recruiter.linkedin_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center w-8 h-8 rounded-lg border border-border-subtle text-[#0A66C2] hover:bg-blue-50 transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </div>
  )
}
