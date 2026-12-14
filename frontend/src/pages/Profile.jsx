import { useState, useEffect } from 'react'
import { useAuthContext } from '../context/AuthContext'
import {
  User, Phone, MapPin, Link2, Globe, GitBranch, Briefcase, GraduationCap,
  Award, Clock, DollarSign, Shield, FileText, Save, CheckCircle2, Sparkles
} from 'lucide-react'
import api from '../lib/api'

function Section({ title, icon: Icon, description, children }) {
  return (
    <div className="bg-white border border-border-subtle rounded-2xl p-6">
      <div className="flex items-center gap-2.5 mb-1">
        <div className="w-8 h-8 rounded-lg bg-brand-light flex items-center justify-center">
          <Icon className="w-4 h-4 text-brand" />
        </div>
        <h2 className="text-base font-bold text-brand-dark">{title}</h2>
      </div>
      {description && <p className="text-xs text-text-tertiary mb-4 ml-[42px]">{description}</p>}
      {!description && <div className="mb-4" />}
      {children}
    </div>
  )
}

function Field({ label, value, onChange, placeholder, type = 'text', textarea = false }) {
  const cls = "w-full h-11 px-4 border border-border-subtle rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand transition"
  return (
    <div>
      <label className="block text-xs font-semibold text-text-secondary mb-1.5">{label}</label>
      {textarea ? (
        <textarea
          rows={4}
          value={value || ''}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className={`${cls} h-auto py-3 resize-y`}
        />
      ) : (
        <input
          type={type}
          value={value || ''}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className={cls}
        />
      )}
    </div>
  )
}

export default function Profile() {
  const { user } = useAuthContext()
  const [profile, setProfile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/profile').then(r => {
      const data = r.data
      if (!data.full_name && user?.user_metadata?.full_name) {
        data.full_name = user.user_metadata.full_name
      }
      setProfile(data)
    }).catch(() => setProfile({})).finally(() => setLoading(false))
  }, [])

  const update = (key, val) => setProfile(p => ({ ...p, [key]: val }))

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await api.put('/profile', profile)
      setProfile(res.data)
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch {} finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto animate-pulse space-y-4">
        <div className="h-8 bg-surface rounded w-40" />
        <div className="h-48 bg-surface rounded-2xl" />
        <div className="h-48 bg-surface rounded-2xl" />
      </div>
    )
  }

  const p = profile || {}
  const pct = p.completion_pct || 0

  return (
    <div className="max-w-3xl mx-auto animate-fade-in-up">
      {/* Header with completion */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-dark">Profile</h1>
          <p className="text-sm text-text-secondary mt-1">
            Complete your profile for auto-filling job applications
          </p>
        </div>
        <div className="flex items-center gap-3">
          {saved && (
            <span className="flex items-center gap-1 text-sm text-success font-medium animate-fade-in-up">
              <CheckCircle2 className="w-4 h-4" /> Saved
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 h-10 px-5 bg-brand text-white text-sm font-semibold rounded-xl hover:bg-brand-hover disabled:opacity-50 transition cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </div>

      {/* Completion bar */}
      <div className="bg-white border border-border-subtle rounded-2xl p-5 mb-6">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brand" />
            <span className="text-sm font-bold text-brand-dark">Profile Completion</span>
          </div>
          <span className={`text-sm font-bold ${pct >= 80 ? 'text-success' : pct >= 50 ? 'text-warning' : 'text-error'}`}>
            {pct}%
          </span>
        </div>
        <div className="w-full h-2 bg-surface rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${pct >= 80 ? 'bg-success' : pct >= 50 ? 'bg-warning' : 'bg-brand'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        {pct < 80 && (
          <p className="text-xs text-text-tertiary mt-2">
            Fill in more details to improve your auto-apply success rate
          </p>
        )}
      </div>

      <div className="space-y-6">
        {/* Personal Information */}
        <Section title="Personal Information" icon={User} description="Basic contact details for job applications">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Full Name" value={p.full_name} onChange={v => update('full_name', v)} placeholder="John Doe" />
            <Field label="Phone" value={p.phone} onChange={v => update('phone', v)} placeholder="+1 (555) 000-0000" type="tel" />
            <Field label="Location" value={p.location} onChange={v => update('location', v)} placeholder="San Francisco, CA" />
            <Field label="Current Title" value={p.current_title} onChange={v => update('current_title', v)} placeholder="Software Engineer" />
            <Field label="Current Company" value={p.current_company} onChange={v => update('current_company', v)} placeholder="Acme Inc." />
            <Field label="Years of Experience" value={p.years_of_experience} onChange={v => update('years_of_experience', v)} placeholder="5" />
          </div>
        </Section>

        {/* Online Presence */}
        <Section title="Online Presence" icon={Globe} description="Links to your professional profiles">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-2">
              <Link2 className="w-4 h-4 text-[#0A66C2] shrink-0" />
              <div className="flex-1">
                <Field label="LinkedIn" value={p.linkedin_url} onChange={v => update('linkedin_url', v)} placeholder="linkedin.com/in/johndoe" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-brand-dark shrink-0" />
              <div className="flex-1">
                <Field label="GitHub" value={p.github_url} onChange={v => update('github_url', v)} placeholder="github.com/johndoe" />
              </div>
            </div>
            <div className="sm:col-span-2 flex items-center gap-2">
              <Globe className="w-4 h-4 text-brand shrink-0" />
              <div className="flex-1">
                <Field label="Portfolio / Website" value={p.portfolio_url} onChange={v => update('portfolio_url', v)} placeholder="johndoe.dev" />
              </div>
            </div>
          </div>
        </Section>

        {/* Professional Summary */}
        <Section title="Professional Summary" icon={FileText} description="A brief overview used in cover letters and applications">
          <Field label="Summary" value={p.summary} onChange={v => update('summary', v)} placeholder="Experienced software engineer with 5+ years in full-stack development..." textarea />
        </Section>

        {/* Skills & Education */}
        <Section title="Skills & Education" icon={GraduationCap} description="Technical skills, education background, and certifications">
          <div className="space-y-4">
            <Field label="Skills (comma-separated)" value={p.skills} onChange={v => update('skills', v)} placeholder="React, Python, TypeScript, AWS, Docker" />
            <Field label="Education" value={p.education} onChange={v => update('education', v)} placeholder="B.S. Computer Science, Stanford University, 2020" textarea />
            <Field label="Certifications" value={p.certifications} onChange={v => update('certifications', v)} placeholder="AWS Solutions Architect, Google Cloud Professional" />
          </div>
        </Section>

        {/* Experience */}
        <Section title="Work Experience" icon={Briefcase} description="Recent work history for resume matching">
          <Field label="Experience" value={p.experience} onChange={v => update('experience', v)} placeholder="Software Engineer at Google (2020-2024)&#10;Built microservices handling 1M+ requests/day..." textarea />
        </Section>

        {/* Job Preferences */}
        <Section title="Job Preferences" icon={DollarSign} description="Preferences used by the AI agent when applying">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Expected Salary" value={p.expected_salary} onChange={v => update('expected_salary', v)} placeholder="$120K - $150K" />
            <Field label="Notice Period" value={p.notice_period} onChange={v => update('notice_period', v)} placeholder="2 weeks" />
            <Field label="Visa Status" value={p.visa_status} onChange={v => update('visa_status', v)} placeholder="US Citizen" />
          </div>
        </Section>
      </div>

      {/* Bottom save */}
      <div className="mt-6 flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 h-10 px-6 bg-brand text-white text-sm font-semibold rounded-xl hover:bg-brand-hover disabled:opacity-50 transition cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </div>
    </div>
  )
}
