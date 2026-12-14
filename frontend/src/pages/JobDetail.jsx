import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, ExternalLink, Sparkles, Mail, MapPin, Calendar, Tag } from 'lucide-react'
import api from '../lib/api'
import { useAgent } from '../hooks/useAgent'
import ApprovalModal from '../components/agent/ApprovalModal'
import AgentStatus from '../components/agent/AgentStatus'
import MissingFieldsModal from '../components/agent/MissingFieldsModal'

export default function JobDetail() {
  const { id } = useParams()
  const [job, setJob] = useState(null)
  const [loading, setLoading] = useState(true)
  const { activeRun, startRun, approveRun, cancelRun, submitFields, reset } = useAgent()

  useEffect(() => {
    api.get(`/jobs/${id}`)
      .then(res => setJob(res.data))
      .catch(() => setJob(null))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto animate-pulse">
        <div className="h-4 bg-surface rounded w-24 mb-6" />
        <div className="h-8 bg-surface rounded w-2/3 mb-4" />
        <div className="h-4 bg-surface rounded w-1/3 mb-8" />
        <div className="h-4 bg-surface rounded w-full mb-2" />
        <div className="h-4 bg-surface rounded w-full mb-2" />
        <div className="h-4 bg-surface rounded w-3/4" />
      </div>
    )
  }

  if (!job) {
    return (
      <div className="text-center py-20 bg-white rounded-2xl border border-border-subtle">
        <p className="text-text-secondary font-medium">Job not found.</p>
        <Link to="/jobs" className="mt-4 inline-flex items-center gap-1 text-brand hover:text-brand-hover font-semibold text-sm transition">
          <ArrowLeft className="w-4 h-4" /> Back to Jobs
        </Link>
      </div>
    )
  }

  const handleApplyLink = async () => {
    window.open(job.url, '_blank')
    try { await api.post(`/jobs/${id}/apply-link`) } catch {}
  }

  const handleFormFill = async () => {
    try {
      await startRun('form_filler', { job_id: job.id, job_url: job.url, job_title: job.title, company: job.company })
    } catch {}
  }

  const handleEmailRecruiter = async () => {
    try {
      await startRun('gmail_sender', {
        recruiter_email: job.recruiter_email,
        job_title: job.title,
        company: job.company,
      })
    } catch {}
  }

  const isAgentBusy = activeRun && ['pending', 'approved', 'running'].includes(activeRun.status)

  return (
    <div className="max-w-3xl mx-auto animate-fade-in-up">
      <Link to="/jobs" className="inline-flex items-center gap-1 text-sm text-brand hover:text-brand-hover font-semibold transition">
        <ArrowLeft className="w-4 h-4" /> Back to Jobs
      </Link>

      <div className="mt-4 bg-white border border-border-subtle rounded-2xl p-8">
        <p className="text-sm text-text-secondary font-medium">{job.company || 'Company not listed'}</p>
        <h1 className="mt-1 text-2xl font-extrabold text-brand-dark">{job.title}</h1>

        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-text-tertiary">
          {job.location && (
            <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" /> {job.location}</span>
          )}
          {job.posted_at && (
            <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" /> {new Date(job.posted_at).toLocaleDateString()}</span>
          )}
          {job.category && (
            <span className="flex items-center gap-1.5 bg-surface px-2.5 py-0.5 rounded-full text-xs font-medium"><Tag className="w-3.5 h-3.5" /> {job.category}</span>
          )}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            onClick={handleApplyLink}
            className="flex items-center gap-2 px-6 py-2.5 bg-brand text-white text-sm font-semibold rounded-xl hover:bg-brand-hover transition cursor-pointer"
          >
            Apply on Website <ExternalLink className="w-4 h-4" />
          </button>
          <button
            onClick={handleFormFill}
            disabled={isAgentBusy}
            className="flex items-center gap-2 px-6 py-2.5 bg-purple-600 text-white text-sm font-semibold rounded-xl hover:bg-purple-700 disabled:opacity-50 transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4" /> AI Form Fill
          </button>
          {job.recruiter_email && (
            <button
              onClick={handleEmailRecruiter}
              disabled={isAgentBusy}
              className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white text-sm font-semibold rounded-xl hover:bg-emerald-700 disabled:opacity-50 transition cursor-pointer"
            >
              <Mail className="w-4 h-4" /> Email Recruiter
            </button>
          )}
        </div>

        <AgentStatus run={activeRun} onDismiss={reset} />

        {job.description && (
          <div className="mt-8 border-t border-border-subtle pt-6">
            <h2 className="text-sm font-bold text-brand-dark mb-3">Job Description</h2>
            <div className="text-sm text-text-secondary leading-relaxed whitespace-pre-line">
              {job.description}
            </div>
          </div>
        )}
      </div>

      <ApprovalModal run={activeRun} onApprove={approveRun} onCancel={cancelRun} />
      <MissingFieldsModal run={activeRun} onSubmit={submitFields} onCancel={cancelRun} />
    </div>
  )
}
