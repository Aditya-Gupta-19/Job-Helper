import { Link } from 'react-router-dom'
import { MapPin, Clock, ArrowRight } from 'lucide-react'

function timeAgo(dateStr) {
  if (!dateStr) return ''
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 30) return `${days}d ago`
  return `${Math.floor(days / 30)}mo ago`
}

export default function JobCard({ job, onApply }) {
  return (
    <div className="bg-white border border-border-subtle rounded-2xl hover:border-brand/30 hover:shadow-lg hover:shadow-brand/5 transition-all duration-300 p-5 flex flex-col">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-text-secondary font-medium">{job.company || 'Company not listed'}</p>
        {job.recruiter_email && (
          <span className="shrink-0 text-xs bg-success/10 text-success px-2.5 py-0.5 rounded-full font-medium">
            Email available
          </span>
        )}
      </div>

      <h3 className="mt-1.5 text-base font-bold text-brand-dark line-clamp-2">{job.title}</h3>

      <div className="mt-2 flex items-center gap-3 text-xs text-text-tertiary">
        {job.location && (
          <span className="flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5" /> {job.location}
          </span>
        )}
        {job.posted_at && (
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> {timeAgo(job.posted_at)}
          </span>
        )}
      </div>

      {job.description && (
        <p className="mt-3 text-sm text-text-secondary line-clamp-3 leading-relaxed">{job.description}</p>
      )}

      <div className="mt-auto pt-4 flex items-center gap-3">
        <button
          onClick={() => onApply?.(job)}
          className="px-5 py-2 bg-brand text-white text-sm font-semibold rounded-xl hover:bg-brand-hover transition cursor-pointer"
        >
          Apply
        </button>
        <Link
          to={`/jobs/${job.id}`}
          className="flex items-center gap-1 text-sm text-brand hover:text-brand-hover font-semibold transition"
        >
          Details <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  )
}
