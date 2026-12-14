import { useState, useEffect } from 'react'
import { Search, Users, ChevronLeft, ChevronRight, Sparkles, Building2, Filter, X, Zap } from 'lucide-react'
import { useRecruiters } from '../hooks/useRecruiters'
import RecruiterList from '../components/recruiters/RecruiterList'
import EmailModal from '../components/recruiters/EmailModal'
import BulkEmailModal from '../components/recruiters/BulkEmailModal'
import api from '../lib/api'

export default function Recruiters() {
  const { recruiters, loading, total, page, setPage, search, setSearch, refetch } = useRecruiters()
  const [modalRecruiter, setModalRecruiter] = useState(null)
  const [stats, setStats] = useState(null)
  const [companyFilter, setCompanyFilter] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkCount, setBulkCount] = useState(10)

  useEffect(() => {
    api.get('/recruiters/stats').then(r => setStats(r.data)).catch(() => {})
  }, [])

  const totalPages = Math.ceil(total / 20) || 1
  const topCompanies = stats?.top_companies || []

  return (
    <div className="animate-fade-in-up">
      {/* Header with stats strip */}
      <div className="mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
          <div>
            <h1 className="text-2xl font-extrabold text-brand-dark">Recruiters</h1>
            <p className="text-sm text-text-secondary mt-1">
              {loading ? (
                <span className="flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-brand animate-pulse" /> Loading...
                </span>
              ) : (
                <>{total.toLocaleString()} recruiter{total !== 1 ? 's' : ''} ranked by responsiveness</>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-white border border-border-subtle rounded-xl px-1.5">
              <button
                onClick={() => setBulkOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-white bg-brand rounded-lg hover:bg-brand-hover transition cursor-pointer"
              >
                <Zap className="w-4 h-4" /> Bulk Email
              </button>
              <input
                type="number"
                min={1}
                max={50}
                value={bulkCount}
                onChange={e => setBulkCount(Math.max(1, Math.min(50, parseInt(e.target.value) || 10)))}
                className="w-12 h-8 text-center text-sm font-semibold border border-border-subtle rounded-lg focus:outline-none focus:ring-2 focus:ring-brand"
                title="Number of recruiters (1-50)"
              />
            </div>
            <button
              onClick={() => setShowFilters(f => !f)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl border transition cursor-pointer ${
                showFilters ? 'bg-brand text-white border-brand' : 'bg-white text-brand-dark border-border-subtle hover:border-brand/30'
              }`}
            >
              <Filter className="w-4 h-4" /> Filters
            </button>
          </div>
        </div>

        {/* Stats cards */}
        {stats && (
          <div className="grid grid-cols-3 gap-4 mb-5">
            <div className="bg-white border border-border-subtle rounded-xl p-4 text-center">
              <p className="text-2xl font-extrabold text-brand-dark">{stats.total?.toLocaleString()}</p>
              <p className="text-xs text-text-tertiary mt-0.5">Total Recruiters</p>
            </div>
            <div className="bg-white border border-border-subtle rounded-xl p-4 text-center">
              <p className="text-2xl font-extrabold text-brand">{(stats.companies || stats.total_companies)?.toLocaleString()}</p>
              <p className="text-xs text-text-tertiary mt-0.5">Companies</p>
            </div>
            <div className="bg-white border border-border-subtle rounded-xl p-4 text-center">
              <p className="text-2xl font-extrabold text-emerald-600">{(stats.companies || stats.total_companies) ? Math.round(stats.total / (stats.companies || stats.total_companies)) : '—'}</p>
              <p className="text-xs text-text-tertiary mt-0.5">Avg per Company</p>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary" />
          <input
            type="text"
            placeholder="Search by name, email, or company..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            className="w-full h-11 pl-11 pr-4 border border-border-subtle rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand focus:border-brand transition bg-white"
          />
        </div>

        {/* Filter panel */}
        {showFilters && topCompanies.length > 0 && (
          <div className="mt-3 bg-white border border-border-subtle rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold text-text-secondary flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" /> Top Companies
              </p>
              {companyFilter && (
                <button
                  onClick={() => { setCompanyFilter(''); setSearch(''); setPage(1) }}
                  className="text-[10px] text-brand font-bold hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  Clear <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {topCompanies.map(c => (
                <button
                  key={c.company}
                  onClick={() => {
                    const val = companyFilter === c.company ? '' : c.company
                    setCompanyFilter(val)
                    setSearch(val)
                    setPage(1)
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                    companyFilter === c.company
                      ? 'bg-brand text-white border-brand'
                      : 'bg-surface text-text-secondary border-transparent hover:border-brand/30'
                  }`}
                >
                  {c.company} <span className="text-[10px] opacity-70">({c.count})</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white border border-border-subtle rounded-2xl p-5 animate-pulse">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-surface" />
                <div className="flex-1">
                  <div className="h-4 bg-surface rounded w-1/2 mb-2" />
                  <div className="h-3 bg-surface rounded w-3/4" />
                </div>
              </div>
              <div className="h-3 bg-surface rounded w-1/3 mt-3" />
            </div>
          ))}
        </div>
      ) : recruiters.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-border-subtle">
          <div className="w-16 h-16 rounded-2xl bg-brand-light flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-brand" />
          </div>
          <p className="text-brand-dark font-bold text-lg">No recruiters found</p>
          <p className="text-sm text-text-secondary mt-2 max-w-sm mx-auto">
            {search ? 'Try a different search term.' : 'Recruiters will appear once imported.'}
          </p>
        </div>
      ) : (
        <>
          <RecruiterList recruiters={recruiters} onEmail={setModalRecruiter} />

          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-border-subtle">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="flex items-center gap-1 px-4 py-2 text-sm font-medium border border-border-subtle rounded-xl disabled:opacity-40 hover:bg-surface transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              <span className="text-sm text-text-secondary font-medium">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="flex items-center gap-1 px-4 py-2 text-sm font-medium border border-border-subtle rounded-xl disabled:opacity-40 hover:bg-surface transition cursor-pointer"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}

      <EmailModal
        recruiter={modalRecruiter}
        isOpen={!!modalRecruiter}
        onClose={() => setModalRecruiter(null)}
      />

      <BulkEmailModal
        isOpen={bulkOpen}
        onClose={() => { setBulkOpen(false); refetch() }}
        count={bulkCount}
      />
    </div>
  )
}
