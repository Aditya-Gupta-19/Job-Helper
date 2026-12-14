import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle2, Unplug, Mail, X, Plus, Upload, FileText, User, Shield, MessageSquare } from 'lucide-react'
import api from '../lib/api'
import { useAuthContext } from '../context/AuthContext'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

const DEFAULT_TEMPLATE = `Hi {recruiter_name},

I'm reaching out regarding {role} opportunities at {company}. I believe my experience aligns well with your team's needs and I'd love to discuss how I can contribute.

I've attached my resume for your review. Would you have time for a brief conversation this week?

Best regards,
{user_name}`

function Section({ title, icon: Icon, children }) {
  return (
    <div className="bg-white border border-border-subtle rounded-2xl p-6">
      <div className="flex items-center gap-2.5 mb-4">
        {Icon && (
          <div className="w-8 h-8 rounded-lg bg-brand-light flex items-center justify-center">
            <Icon className="w-4 h-4 text-brand" />
          </div>
        )}
        <h2 className="text-base font-bold text-brand-dark">{title}</h2>
      </div>
      {children}
    </div>
  )
}

function SaveBtn({ onClick, loading, saved, label = 'Save' }) {
  return (
    <div className="flex items-center gap-3">
      <button
        onClick={onClick}
        disabled={loading}
        className="mt-3 h-10 px-5 bg-brand text-white text-sm font-semibold rounded-xl hover:bg-brand-hover disabled:opacity-50 transition cursor-pointer"
      >
        {loading ? 'Saving...' : label}
      </button>
      {saved && (
        <span className="mt-3 flex items-center gap-1 text-sm text-success font-medium">
          <CheckCircle2 className="w-4 h-4" /> Saved
        </span>
      )}
    </div>
  )
}

export default function Settings() {
  const { user, settings: authSettings, refreshSettings } = useAuthContext()
  const [s, setS] = useState(null)
  const [saving, setSaving] = useState({})
  const [saved, setSaved] = useState({})
  const [roleInput, setRoleInput] = useState('')
  const [connecting, setConnecting] = useState(false)
  const [connectError, setConnectError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()

  useEffect(() => {
    api.get('/settings').then(res => {
      const data = res.data
      if (!data.email_template) data.email_template = DEFAULT_TEMPLATE
      setS(data)
    }).catch(() => {})
  }, [])

  // Handle Gmail OAuth callback on /settings
  useEffect(() => {
    const code = searchParams.get('code')
    if (code && s !== null) {
      setConnecting(true)
      setConnectError('')
      searchParams.delete('code')
      searchParams.delete('scope')
      setSearchParams(searchParams, { replace: true })
      api.post('/settings/gmail', {
        code,
        redirect_uri: `${window.location.origin}/settings`,
      })
        .then(() => {
          setS(prev => ({ ...prev, has_gmail: true }))
          refreshSettings()
        })
        .catch(err => setConnectError(err.response?.data?.detail || 'Failed to connect Gmail'))
        .finally(() => setConnecting(false))
    }
  }, [searchParams, setSearchParams, s, refreshSettings])

  if (!s) {
    return (
      <div className="max-w-2xl mx-auto animate-pulse space-y-4">
        <div className="h-8 bg-surface rounded w-32" />
        <div className="h-32 bg-surface rounded-2xl" />
        <div className="h-32 bg-surface rounded-2xl" />
      </div>
    )
  }

  const save = async (key, endpoint, body) => {
    setSaving(p => ({ ...p, [key]: true }))
    try {
      await api.put(endpoint, body)
      setSaved(p => ({ ...p, [key]: true }))
      setTimeout(() => setSaved(p => ({ ...p, [key]: false })), 2000)
      refreshSettings()
    } catch {} finally {
      setSaving(p => ({ ...p, [key]: false }))
    }
  }

  const disconnectGmail = async () => {
    setSaving(p => ({ ...p, gmail: true }))
    try {
      await api.delete('/settings/gmail')
      setS(prev => ({ ...prev, has_gmail: false }))
      refreshSettings()
    } catch {} finally {
      setSaving(p => ({ ...p, gmail: false }))
    }
  }

  const connectGmail = () => {
    const params = new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      redirect_uri: `${window.location.origin}/settings`,
      response_type: 'code',
      scope: 'https://www.googleapis.com/auth/gmail.send',
      access_type: 'offline',
      prompt: 'consent',
    })
    window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params}`
  }

  // Multi-role tag helpers
  const roles = s.search_role ? s.search_role.split(',').map(r => r.trim()).filter(Boolean) : []

  const addRole = () => {
    const val = roleInput.trim()
    if (!val || roles.includes(val)) return
    const updated = [...roles, val].join(', ')
    setS(p => ({ ...p, search_role: updated }))
    setRoleInput('')
  }

  const removeRole = (role) => {
    const updated = roles.filter(r => r !== role).join(', ')
    setS(p => ({ ...p, search_role: updated }))
  }

  const handleRoleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addRole()
    }
  }

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await api.post('/settings/resume', form)
      setS(prev => ({ ...prev, resume_url: res.data.resume_url }))
      refreshSettings()
    } catch {} finally {
      setUploading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto animate-fade-in-up">
      <h1 className="text-2xl font-extrabold text-brand-dark mb-6">Settings</h1>

      <div className="space-y-6">
        {/* Profile */}
        <Section title="Profile" icon={User}>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-full bg-brand-light flex items-center justify-center text-xl font-bold text-brand">
              {(user?.user_metadata?.full_name || user?.email || '?')[0].toUpperCase()}
            </div>
            <div>
              <p className="font-bold text-brand-dark">
                {user?.user_metadata?.full_name || 'Job Seeker'}
              </p>
              <p className="text-sm text-text-secondary">{user?.email}</p>
            </div>
          </div>
          {/* Resume */}
          <div className="mt-4 p-4 bg-surface rounded-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-text-tertiary" />
                <div>
                  <p className="text-sm font-medium text-brand-dark">Resume</p>
                  <p className="text-xs text-text-tertiary">
                    {s.resume_url ? 'Resume uploaded' : 'No resume uploaded yet'}
                  </p>
                </div>
              </div>
              <label className="flex items-center gap-2 h-9 px-4 bg-brand text-white text-xs font-semibold rounded-lg hover:bg-brand-hover transition cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading...' : s.resume_url ? 'Replace' : 'Upload'}
                <input type="file" accept=".pdf" className="hidden" onChange={handleResumeUpload} disabled={uploading} />
              </label>
            </div>
          </div>
        </Section>

        {/* Target Roles */}
        <Section title="Target Roles" icon={MessageSquare}>
          <p className="text-xs text-text-tertiary mb-3">
            Add multiple roles you're interested in. Press Enter or comma to add.
          </p>
          <div className="flex flex-wrap gap-2 mb-3">
            {roles.map(role => (
              <span key={role} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-light text-brand text-sm font-medium rounded-lg">
                {role}
                <button onClick={() => removeRole(role)} className="hover:text-error transition cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={roleInput}
              onChange={e => setRoleInput(e.target.value)}
              onKeyDown={handleRoleKeyDown}
              placeholder="e.g. AI Engineer, Frontend Developer"
              className="flex-1 h-11 px-4 border border-border-subtle rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand transition"
            />
            <button
              onClick={addRole}
              disabled={!roleInput.trim()}
              className="h-11 px-4 bg-surface border border-border-subtle rounded-xl text-sm font-medium text-brand-dark hover:bg-brand-light transition disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <SaveBtn
            onClick={() => save('role', '/settings/role', { search_role: s.search_role })}
            loading={saving.role}
            saved={saved.role}
          />
        </Section>

        {/* Gmail Connection */}
        <Section title="Gmail Connection" icon={Mail}>
          {(authSettings?.has_gmail || s.has_gmail) ? (
            <div>
              <div className="flex items-center gap-2 text-sm text-success font-medium mb-3">
                <span className="w-2 h-2 bg-success rounded-full" />
                Gmail connected
              </div>
              <button
                onClick={disconnectGmail}
                disabled={saving.gmail}
                className="flex items-center gap-2 h-10 px-4 border border-error/30 text-error text-sm font-medium rounded-xl hover:bg-error/5 disabled:opacity-50 transition cursor-pointer"
              >
                <Unplug className="w-4 h-4" />
                {saving.gmail ? 'Disconnecting...' : 'Disconnect Gmail'}
              </button>
            </div>
          ) : (
            <div>
              <p className="text-sm text-text-secondary mb-4">
                Connect your Gmail to let the AI agent send applications and recruiter emails on your behalf.
              </p>
              <button
                onClick={connectGmail}
                disabled={connecting}
                className="flex items-center justify-center gap-3 h-12 px-6 bg-white border border-border-subtle rounded-xl text-sm font-semibold text-brand-dark hover:bg-surface hover:border-brand/30 transition shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {connecting ? 'Connecting...' : (
                  <>
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A10.96 10.96 0 0 0 1 12c0 1.77.42 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    Connect Gmail
                  </>
                )}
              </button>
              {connectError && <p className="mt-2 text-sm text-error">{connectError}</p>}
            </div>
          )}
        </Section>

        {/* Email Template */}
        <Section title="Email Template" icon={FileText}>
          <p className="text-xs text-text-tertiary mb-2">
            Variables: <code className="bg-surface px-1 rounded">{'{recruiter_name}'}</code>{' '}
            <code className="bg-surface px-1 rounded">{'{role}'}</code>{' '}
            <code className="bg-surface px-1 rounded">{'{company}'}</code>{' '}
            <code className="bg-surface px-1 rounded">{'{user_name}'}</code>
          </p>
          <textarea
            rows={8}
            value={s.email_template || ''}
            onChange={e => setS(p => ({ ...p, email_template: e.target.value }))}
            className="w-full px-4 py-3 border border-border-subtle rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand transition resize-y"
          />
          <div className="flex items-center gap-3 mt-1">
            <SaveBtn
              onClick={() => save('template', '/settings/template', { email_template: s.email_template })}
              loading={saving.template}
              saved={saved.template}
            />
            <button
              onClick={() => setS(p => ({ ...p, email_template: DEFAULT_TEMPLATE }))}
              className="mt-3 text-xs text-text-tertiary hover:text-brand transition cursor-pointer"
            >
              Reset to default
            </button>
          </div>
        </Section>

        {/* Approval Preference */}
        <Section title="Approval Preference" icon={Shield}>
          <p className="text-xs text-text-tertiary mb-3">
            Controls whether the AI agent asks before sending emails or filling forms.
          </p>
          <div className="space-y-2">
            {[
              { value: 'manual', label: 'Always ask for approval', desc: 'Review every action before it runs' },
              { value: 'auto', label: 'Auto-approve', desc: 'Agent runs immediately (first time still asks)' },
            ].map(opt => (
              <label key={opt.value} className="flex items-start gap-3 p-4 rounded-xl border border-border-subtle cursor-pointer hover:bg-surface transition has-[:checked]:border-brand has-[:checked]:bg-brand-light/30">
                <input
                  type="radio"
                  name="approval"
                  checked={s.approval_pref === opt.value}
                  onChange={() => setS(p => ({ ...p, approval_pref: opt.value }))}
                  className="mt-0.5 accent-brand"
                />
                <div>
                  <p className="text-sm font-semibold text-brand-dark">{opt.label}</p>
                  <p className="text-xs text-text-tertiary">{opt.desc}</p>
                </div>
              </label>
            ))}
          </div>
          <SaveBtn
            onClick={() => save('approval', '/settings/approval', { approval_pref: s.approval_pref })}
            loading={saving.approval}
            saved={saved.approval}
          />
        </Section>
      </div>
    </div>
  )
}
