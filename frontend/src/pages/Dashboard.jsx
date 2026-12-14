import { useState, useEffect } from 'react'
import { BarChart3, CalendarDays, Layers, ChevronLeft, ChevronRight, Mail, FileText, Bell } from 'lucide-react'
import api from '../lib/api'
import StatCards from '../components/dashboard/StatCards'
import GmailStyleTab from '../components/dashboard/GmailStyleTab'
import JobApplicationsTab from '../components/dashboard/JobApplicationsTab'
import DashboardNotificationsTab from '../components/dashboard/DashboardNotificationsTab'

/* ── Tab config ─────────────────────────────────────────── */
const TABS = [
  { key: 'overview', label: 'Overview', icon: BarChart3 },
  { key: 'emails', label: 'Emails', icon: Mail },
  { key: 'tracking', label: 'Email Tracking', icon: Layers },
  { key: 'applications', label: 'Applications', icon: FileText },
  { key: 'notifications', label: 'Notifications', icon: Bell },
]

/* ── Email tracking spreadsheet (existing, unchanged) ──── */
const STATUS_CONFIG = {
  pending: { label: 'Pending', cls: 'bg-surface text-text-secondary' },
  sent: { label: 'Delivered', cls: 'bg-blue-50 text-blue-600' },
  delivered: { label: 'Delivered', cls: 'bg-blue-50 text-blue-600' },
  opened: { label: 'Opened', cls: 'bg-amber-50 text-amber-600' },
  bounced: { label: 'Bounced', cls: 'bg-red-50 text-red-600' },
  replied: { label: 'Replied', cls: 'bg-emerald-50 text-emerald-600' },
}

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending
  return <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide ${cfg.cls}`}>{cfg.label}</span>
}

function SpreadsheetTable({ emails, title, icon: Icon, emptyMsg }) {
  if (!emails.length) {
    return (
      <div className="text-center py-8">
        <Icon className="w-8 h-8 text-text-tertiary mx-auto mb-2" />
        <p className="text-sm text-text-secondary font-medium">{emptyMsg}</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-border-subtle">
            <th className="px-4 py-2.5 text-[10px] font-bold text-text-tertiary uppercase tracking-wider">#</th>
            <th className="px-4 py-2.5 text-[10px] font-bold text-text-tertiary uppercase tracking-wider">Recruiter</th>
            <th className="px-4 py-2.5 text-[10px] font-bold text-text-tertiary uppercase tracking-wider">Email</th>
            <th className="px-4 py-2.5 text-[10px] font-bold text-text-tertiary uppercase tracking-wider">Company</th>
            <th className="px-4 py-2.5 text-[10px] font-bold text-text-tertiary uppercase tracking-wider">Subject</th>
            <th className="px-4 py-2.5 text-[10px] font-bold text-text-tertiary uppercase tracking-wider">Status</th>
            <th className="px-4 py-2.5 text-[10px] font-bold text-text-tertiary uppercase tracking-wider">Sent</th>
            <th className="px-4 py-2.5 text-[10px] font-bold text-text-tertiary uppercase tracking-wider">Replied</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-subtle">
          {emails.map((e, i) => (
            <tr key={e.id || i} className="hover:bg-surface/50 transition text-xs">
              <td className="px-4 py-2.5 text-text-tertiary font-mono">{i + 1}</td>
              <td className="px-4 py-2.5 font-semibold text-brand-dark whitespace-nowrap">{e.recruiter_name || '—'}</td>
              <td className="px-4 py-2.5 text-text-secondary whitespace-nowrap">{e.recruiter_email || '—'}</td>
              <td className="px-4 py-2.5 text-text-secondary whitespace-nowrap">{e.company || '—'}</td>
              <td className="px-4 py-2.5 text-text-secondary max-w-[200px] truncate">{e.subject || '—'}</td>
              <td className="px-4 py-2.5"><StatusBadge status={e.status} /></td>
              <td className="px-4 py-2.5 text-text-tertiary whitespace-nowrap">
                {e.sent_at ? new Date(e.sent_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
              </td>
              <td className="px-4 py-2.5 text-text-tertiary whitespace-nowrap">
                {e.replied_at ? new Date(e.replied_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* ── Main Dashboard ────────────────────────────────────── */
export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('overview')
  const [stats, setStats] = useState(null)
  const [todayEmails, setTodayEmails] = useState([])
  const [allEmails, setAllEmails] = useState([])
  const [allPage, setAllPage] = useState(1)
  const [allTotal, setAllTotal] = useState(0)
  const perPage = 25

  useEffect(() => {
    api.get('/dashboard/stats').then(r => setStats(r.data)).catch(() => {})
    api.get('/dashboard/emails', { params: { page: 1, per_page: 100 } })
      .then(r => {
        const emails = r.data?.emails || []
        const today = new Date().toDateString()
        setTodayEmails(emails.filter(e => e.sent_at && new Date(e.sent_at).toDateString() === today))
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (activeTab === 'tracking') {
      api.get('/dashboard/emails', { params: { page: allPage, per_page: perPage } })
        .then(r => {
          setAllEmails(r.data?.emails || [])
          setAllTotal(r.data?.total ?? 0)
        })
        .catch(() => {})
    }
  }, [allPage, activeTab])

  const totalPages = Math.ceil(allTotal / perPage) || 1

  const todaySent = todayEmails.length
  const todayReplied = todayEmails.filter(e => e.status === 'replied').length
  const todayOpened = todayEmails.filter(e => e.status === 'opened').length

  return (
    <div className="animate-fade-in-up space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-dark">Dashboard</h1>
          <p className="text-sm text-text-secondary mt-1">Track your outreach, applications, and automation</p>
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 p-1 bg-surface rounded-xl border border-border-subtle overflow-x-auto">
        {TABS.map(t => {
          const active = activeTab === t.key
          return (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                active
                  ? 'bg-white text-brand shadow-sm'
                  : 'text-text-secondary hover:text-brand-dark hover:bg-white/50'
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* Tab content */}
      <div>
        {/* ── Section 1: Overview ───────────────────────── */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <StatCards stats={stats} />

            {/* Today's Report */}
            <div className="bg-white border border-border-subtle rounded-2xl overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-border-subtle bg-gradient-to-r from-brand-light/30 to-white">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-brand-light flex items-center justify-center">
                    <CalendarDays className="w-4 h-4 text-brand" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-brand-dark">Today's Report</h2>
                    <p className="text-[10px] text-text-tertiary">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-center">
                    <p className="text-lg font-extrabold text-brand tabular-nums">{todaySent}</p>
                    <p className="text-[9px] text-text-tertiary font-bold uppercase">Sent</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-extrabold text-amber-600 tabular-nums">{todayOpened}</p>
                    <p className="text-[9px] text-text-tertiary font-bold uppercase">Opened</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-extrabold text-emerald-600 tabular-nums">{todayReplied}</p>
                    <p className="text-[9px] text-text-tertiary font-bold uppercase">Replied</p>
                  </div>
                </div>
              </div>
              <SpreadsheetTable
                emails={todayEmails}
                title="Today"
                icon={CalendarDays}
                emptyMsg="No emails sent today yet"
              />
            </div>
          </div>
        )}

        {/* ── Section 2: Emails (Gmail-style) ──────────── */}
        {activeTab === 'emails' && (
          <div className="bg-white border border-border-subtle rounded-2xl p-5">
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-8 h-8 rounded-lg bg-brand-light flex items-center justify-center">
                <Mail className="w-4 h-4 text-brand" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-brand-dark">Today's Emails</h2>
                <p className="text-[10px] text-text-tertiary">Sent emails with full content — Gmail-style view</p>
              </div>
            </div>
            <GmailStyleTab />
          </div>
        )}

        {/* ── Section 3: Email Tracking (Excel format) ─── */}
        {activeTab === 'tracking' && (
          <div className="bg-white border border-border-subtle rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border-subtle bg-gradient-to-r from-purple-50/50 to-white">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center">
                  <Layers className="w-4 h-4 text-purple-600" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-brand-dark">Email Tracking</h2>
                  <p className="text-[10px] text-text-tertiary">{allTotal} total email{allTotal !== 1 ? 's' : ''} tracked</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-center">
                  <p className="text-lg font-extrabold text-brand tabular-nums">{stats?.emails_sent ?? 0}</p>
                  <p className="text-[9px] text-text-tertiary font-bold uppercase">Total Sent</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-extrabold text-emerald-600 tabular-nums">{stats?.emails_replied ?? 0}</p>
                  <p className="text-[9px] text-text-tertiary font-bold uppercase">Replied</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-extrabold text-brand tabular-nums">{stats ? `${Math.round(stats.response_rate * 100)}%` : '0%'}</p>
                  <p className="text-[9px] text-text-tertiary font-bold uppercase">Rate</p>
                </div>
              </div>
            </div>
            <SpreadsheetTable
              emails={allEmails}
              title="Overall"
              icon={Layers}
              emptyMsg="No emails sent yet — start outreach from the Recruiters page"
            />
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-border-subtle bg-surface/30">
                <button
                  onClick={() => setAllPage(p => Math.max(1, p - 1))}
                  disabled={allPage <= 1}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-border-subtle rounded-lg disabled:opacity-40 hover:bg-white transition cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Previous
                </button>
                <span className="text-xs text-text-secondary font-medium">
                  Page {allPage} of {totalPages}
                </span>
                <button
                  onClick={() => setAllPage(p => Math.min(totalPages, p + 1))}
                  disabled={allPage >= totalPages}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-border-subtle rounded-lg disabled:opacity-40 hover:bg-white transition cursor-pointer"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── Section 4: Job Applications ──────────────── */}
        {activeTab === 'applications' && (
          <div className="bg-white border border-border-subtle rounded-2xl overflow-hidden">
            <div className="flex items-center gap-2.5 px-5 py-3.5 border-b border-border-subtle bg-gradient-to-r from-purple-50/50 to-white">
              <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center">
                <FileText className="w-4 h-4 text-purple-600" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-brand-dark">Job Applications</h2>
                <p className="text-[10px] text-text-tertiary">All applications — direct, form fill, and email outreach</p>
              </div>
            </div>
            <JobApplicationsTab />
          </div>
        )}

        {/* ── Section 5: Notifications ─────────────────── */}
        {activeTab === 'notifications' && (
          <div className="bg-white border border-border-subtle rounded-2xl p-5">
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center">
                <Bell className="w-4 h-4 text-amber-600" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-brand-dark">Notifications</h2>
                <p className="text-[10px] text-text-tertiary">Recruiter replies, agent completions, and updates</p>
              </div>
            </div>
            <DashboardNotificationsTab />
          </div>
        )}
      </div>
    </div>
  )
}
