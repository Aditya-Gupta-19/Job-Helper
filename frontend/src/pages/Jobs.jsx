import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'
import { useJobs } from '../hooks/useJobs'
import { Search, ChevronLeft, ChevronRight, Briefcase, Settings, Sparkles, RefreshCw, Clock } from 'lucide-react'
import JobList from '../components/jobs/JobList'
import ApplyModal from '../components/jobs/ApplyModal'

export default function Jobs() {
  const { settings } = useAuthContext()
  const { jobs, loading, total, page, setPage, search, setSearch, refetch } = useJobs()
  const [applyJob, setApplyJob] = useState(null)

  const roles = settings?.search_role
    ? settings.search_role.split(',').map(r => r.trim()).filter(Boolean)
    : []

  const [inputValue, setInputValue] = useState(search || roles[0] || '')

  useEffect(() => {
    if (!inputValue && roles.length > 0) setInputValue(roles[0])
  }, [settings?.search_role])

  useEffect(() => {
    const t = setTimeout(() => setSearch(inputValue), 500)
    return () => clearTimeout(t)
  }, [inputValue, setSearch])

  const totalPages = Math.ceil(total / 20) || 1

  return (
    <div className="animate-fade-in-up">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-extrabold text-brand-dark">Jobs</h1>
            <p className="text-sm text-text-secondary mt-1">
              {loading ? (
                <span className="flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-brand animate-pulse" /> Searching...
                </span>
              ) : total > 0 ? (
                <span className="flex items-center gap-1.5">
                  {total.toLocaleString()} job{total !== 1 ? 's' : ''} found
                  <span className="inline-flex items-center gap-1 ml-2 px-2 py-0.5 bg-emerald-50 text-emerald-600 text-[10px] font-bold rounded-full">
                    <Clock className="w-3 h-3" /> Updated 3x daily
                  </span>
                </span>
              ) : (
                <>0 jobs found</>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={refetch}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-white text-brand-dark border border-border-subtle rounded-xl hover:bg-surface hover:border-brand/30 transition cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            {roles.length === 0 && (
              <Link
                to="/settings"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-brand text-white rounded-xl hover:bg-brand-hover transition"
              >
                <Settings className="w-4 h-4" /> Set Role
              </Link>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-tertiary" />
          <input
            type="text"
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            placeholder="Search jobs (e.g., AI Engineer, Frontend Developer)"
            className="w-full h-12 pl-12 pr-4 border border-border-subtle rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand focus:border-brand transition bg-white"
          />
        </div>

        {/* Role chips */}
        {roles.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {roles.map(r => (
              <button
                key={r}
                onClick={() => setInputValue(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                  inputValue === r
                    ? 'bg-brand text-white border-brand shadow-sm shadow-brand/20'
                    : 'bg-white text-text-secondary border-border-subtle hover:border-brand/30'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white border border-border-subtle rounded-2xl p-5 animate-pulse">
              <div className="h-3 bg-surface rounded w-1/3 mb-3" />
              <div className="h-5 bg-surface rounded w-3/4 mb-4" />
              <div className="h-3 bg-surface rounded w-1/2 mb-3" />
              <div className="h-3 bg-surface rounded w-full mb-2" />
              <div className="h-3 bg-surface rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-border-subtle">
          <div className="w-16 h-16 rounded-2xl bg-brand-light flex items-center justify-center mx-auto mb-4">
            <Briefcase className="w-8 h-8 text-brand" />
          </div>
          <p className="text-brand-dark font-bold text-lg">No jobs found</p>
          <p className="text-sm text-text-secondary mt-2 max-w-sm mx-auto">
            {!search && roles.length === 0
              ? 'Set a target role in Settings to see matching jobs automatically.'
              : 'Try a different search term or adjust your target roles. Jobs are pre-fetched 3 times daily.'}
          </p>
          {roles.length === 0 && (
            <Link
              to="/settings"
              className="inline-flex items-center gap-2 mt-4 px-5 py-2.5 bg-brand text-white text-sm font-semibold rounded-xl hover:bg-brand-hover transition"
            >
              <Settings className="w-4 h-4" /> Set Target Role
            </Link>
          )}
        </div>
      ) : (
        <JobList jobs={jobs} onApply={setApplyJob} />
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-4">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="flex items-center gap-1 px-4 py-2.5 text-sm font-medium border border-border-subtle rounded-xl hover:bg-surface transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>
          <span className="text-sm text-text-secondary font-medium">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="flex items-center gap-1 px-4 py-2.5 text-sm font-medium border border-border-subtle rounded-xl hover:bg-surface transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      <ApplyModal job={applyJob} isOpen={!!applyJob} onClose={() => setApplyJob(null)} />
    </div>
  )
}
