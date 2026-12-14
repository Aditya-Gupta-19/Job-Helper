import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X, Sparkles, PenLine, Send, Paperclip, Edit3, FileText, Loader2, Minimize2, Maximize2, Eye, Upload } from 'lucide-react'
import { useAuthContext } from '../../context/AuthContext'
import { useAgent } from '../../hooks/useAgent'
import ApprovalModal from '../agent/ApprovalModal'
import AgentStatus from '../agent/AgentStatus'
import api from '../../lib/api'

const DEFAULT_TEMPLATE = `Hi {recruiter_name},

I'm reaching out regarding {role} opportunities at {company}. I believe my experience aligns well with your team's needs and I'd love to discuss how I can contribute.

I've attached my resume for your review. Would you have time for a brief conversation this week?

Best regards,
{user_name}`

function fillTemplate(template, vars) {
  return (template || DEFAULT_TEMPLATE)
    .replace(/{recruiter_name}/g, vars.recruiter_name || '')
    .replace(/{company}/g, vars.company || '')
    .replace(/{role}/g, vars.role || '')
    .replace(/{user_name}/g, vars.user_name || '')
}

export default function EmailModal({ recruiter, isOpen, onClose }) {
  const { user, settings } = useAuthContext()
  const { activeRun, startRun, approveRun, cancelRun, reset } = useAgent()

  const [mode, setMode] = useState(null)
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState(false)
  const [userTemplate, setUserTemplate] = useState('')
  const [savingTemplate, setSavingTemplate] = useState(false)
  const [minimized, setMinimized] = useState(false)

  const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || ''
  const roles = settings?.search_role
    ? settings.search_role.split(',').map(r => r.trim()).filter(Boolean)
    : []
  const primaryRole = roles[0] || 'open'

  useEffect(() => {
    if (!isOpen) {
      setMode(null)
      setSubject('')
      setBody('')
      setSent(false)
      setEditingTemplate(false)
      setMinimized(false)
      reset()
      return
    }
    api.get('/settings').then(r => {
      setUserTemplate(r.data.email_template || DEFAULT_TEMPLATE)
    }).catch(() => setUserTemplate(DEFAULT_TEMPLATE))
  }, [isOpen])

  useEffect(() => {
    if (!recruiter || !isOpen) return
    if (mode === 'manual') {
      setSubject(`Regarding ${primaryRole} Opportunities at ${recruiter.company || 'Your Company'}`)
      setBody('')
    } else if (mode === 'ai') {
      const tmpl = userTemplate || DEFAULT_TEMPLATE
      setSubject(`Regarding ${primaryRole} Opportunities at ${recruiter.company || 'Your Company'}`)
      setBody(fillTemplate(tmpl, {
        recruiter_name: recruiter.name || 'Hiring Manager',
        company: recruiter.company || 'your company',
        role: primaryRole,
        user_name: userName,
      }))
    }
  }, [mode, recruiter])

  if (!isOpen || !recruiter) return null

  const handleSend = async () => {
    setSending(true)
    try {
      await startRun('gmail_sender', {
        recruiter_id: recruiter.id,
        recruiter_name: recruiter.name,
        recruiter_email: recruiter.email,
        company: recruiter.company,
        custom_subject: subject,
        custom_body: body,
      })
      setSent(true)
    } catch {} finally {
      setSending(false)
    }
  }

  const handleSaveTemplate = async () => {
    setSavingTemplate(true)
    try {
      await api.put('/settings/template', { email_template: userTemplate })
      setEditingTemplate(false)
    } catch {} finally {
      setSavingTemplate(false)
    }
  }

  const handleClose = () => {
    reset()
    onClose()
  }

  const isAgentBusy = activeRun && ['pending', 'approved', 'running'].includes(activeRun.status)

  // Portal to document.body so position:fixed works even inside transformed parents
  return createPortal(
    <>
      <div
        className="fixed bottom-0 right-6 z-50 flex flex-col bg-white rounded-t-xl shadow-2xl shadow-brand-dark/20 border border-border-subtle border-b-0 overflow-hidden animate-fade-in-up"
        style={{ width: minimized ? 320 : (mode ? 480 : 360), maxHeight: minimized ? 48 : '80vh' }}
      >
        {/* Title bar — always visible, click to minimize/maximize */}
        <div
          className="flex items-center justify-between px-4 h-12 bg-brand-dark text-white shrink-0 cursor-pointer select-none"
          onClick={() => mode && setMinimized(m => !m)}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Send className="w-3.5 h-3.5 shrink-0" />
            <span className="text-sm font-semibold truncate">
              {sent ? 'Sent!' : mode ? `To: ${recruiter.name || recruiter.email}` : 'New Email'}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {mode && !sent && (
              <button onClick={e => { e.stopPropagation(); setMinimized(m => !m) }} className="p-1 hover:bg-white/10 rounded transition cursor-pointer">
                {minimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
              </button>
            )}
            <button onClick={e => { e.stopPropagation(); handleClose() }} className="p-1 hover:bg-white/10 rounded transition cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {minimized ? null : (
          <div className="overflow-y-auto flex-1">
            {/* Recruiter info strip */}
            <div className="px-4 py-2.5 bg-surface/50 border-b border-border-subtle">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-brand-light flex items-center justify-center shrink-0">
                  <span className="text-[10px] font-bold text-brand">
                    {(recruiter.name || '??').slice(0, 2).toUpperCase()}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-brand-dark truncate">{recruiter.name || 'Unknown'}</p>
                  <p className="text-[10px] text-text-tertiary truncate">{recruiter.email} · {recruiter.company || ''}</p>
                </div>
              </div>
            </div>

            {/* Mode chooser */}
            {!mode && !sent && (
              <div className="p-4">
                <p className="text-xs text-text-secondary mb-3 font-medium">Choose how to compose:</p>
                <div className="space-y-2">
                  <button
                    onClick={() => setMode('manual')}
                    className="w-full flex items-center gap-3 p-3.5 rounded-xl border border-border-subtle hover:border-brand/30 hover:bg-brand-light/20 transition cursor-pointer group"
                  >
                    <div className="w-10 h-10 rounded-lg bg-surface flex items-center justify-center group-hover:bg-brand-light transition shrink-0">
                      <PenLine className="w-5 h-5 text-text-secondary group-hover:text-brand transition" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-bold text-brand-dark">Write Manually</p>
                      <p className="text-[10px] text-text-tertiary">Compose your own email from scratch</p>
                    </div>
                  </button>
                  <button
                    onClick={() => setMode('ai')}
                    className="w-full flex items-center gap-3 p-3.5 rounded-xl border border-brand/20 bg-gradient-to-r from-brand-light/30 to-purple-50/30 hover:border-brand/40 hover:shadow-sm transition cursor-pointer group"
                  >
                    <div className="w-10 h-10 rounded-lg bg-brand-light flex items-center justify-center group-hover:bg-brand transition shrink-0">
                      <Sparkles className="w-5 h-5 text-brand group-hover:text-white transition" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-bold text-brand">AI Written</p>
                      <p className="text-[10px] text-text-tertiary">Auto-fills from your saved template</p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Compose form */}
            {mode && !sent && (
              <div className="p-4 space-y-3">
                <div>
                  <label className="block text-[10px] font-bold text-text-tertiary mb-1 uppercase tracking-wider">To</label>
                  <div className="h-9 px-3 flex items-center bg-surface border border-border-subtle rounded-lg text-xs text-text-secondary">
                    {recruiter.email}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-text-tertiary mb-1 uppercase tracking-wider">Subject</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                    placeholder="Email subject..."
                    className="w-full h-9 px-3 border border-border-subtle rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-brand transition"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] font-bold text-text-tertiary uppercase tracking-wider">Body</label>
                    {mode === 'ai' && !editingTemplate && (
                      <button
                        onClick={() => setEditingTemplate(true)}
                        className="flex items-center gap-1 text-[10px] font-bold text-brand hover:underline cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" /> Edit Template
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={8}
                    value={body}
                    onChange={e => setBody(e.target.value)}
                    placeholder={mode === 'manual' ? 'Write your email here...' : ''}
                    className="w-full px-3 py-2 border border-border-subtle rounded-lg text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand transition resize-y"
                  />
                </div>

                {/* Template editor inline */}
                {editingTemplate && (
                  <div className="p-3 bg-surface rounded-lg border border-border-subtle">
                    <p className="text-[10px] font-bold text-text-secondary mb-1">Default Template</p>
                    <p className="text-[9px] text-text-tertiary mb-1.5">
                      Variables: {'{recruiter_name}'} {'{role}'} {'{company}'} {'{user_name}'}
                    </p>
                    <textarea
                      rows={5}
                      value={userTemplate}
                      onChange={e => setUserTemplate(e.target.value)}
                      className="w-full px-2 py-1.5 border border-border-subtle rounded text-[10px] font-mono focus:outline-none focus:ring-2 focus:ring-brand transition resize-y"
                    />
                    <div className="flex items-center gap-2 mt-1.5">
                      <button
                        onClick={handleSaveTemplate}
                        disabled={savingTemplate}
                        className="h-7 px-3 bg-brand text-white text-[10px] font-semibold rounded hover:bg-brand-hover disabled:opacity-50 transition cursor-pointer"
                      >
                        {savingTemplate ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        onClick={() => {
                          setEditingTemplate(false)
                          setBody(fillTemplate(userTemplate, {
                            recruiter_name: recruiter.name || 'Hiring Manager',
                            company: recruiter.company || 'your company',
                            role: primaryRole,
                            user_name: userName,
                          }))
                        }}
                        className="h-7 px-3 text-[10px] font-medium text-text-secondary hover:text-brand-dark transition cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                )}

                <div className="p-3 bg-surface rounded-lg border border-border-subtle">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] font-bold text-text-tertiary uppercase tracking-wider">Resume</label>
                  </div>
                  {settings?.resume_url ? (
                    <div className="flex items-center gap-2">
                      <Paperclip className="w-3.5 h-3.5 text-brand shrink-0" />
                      <span className="text-xs text-text-secondary truncate flex-1">resume.pdf</span>
                      <a
                        href={settings.resume_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-[10px] font-bold text-brand hover:underline"
                        onClick={e => e.stopPropagation()}
                      >
                        <Eye className="w-3 h-3" /> View
                      </a>
                    </div>
                  ) : (
                    <p className="text-[10px] text-warning font-medium">No resume uploaded. Go to Settings to upload.</p>
                  )}
                </div>

                <AgentStatus run={activeRun} onDismiss={reset} />

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={handleSend}
                    disabled={sending || isAgentBusy || !subject.trim() || !body.trim()}
                    className="flex-1 flex items-center justify-center gap-2 h-9 bg-brand text-white text-xs font-semibold rounded-lg hover:bg-brand-hover disabled:opacity-50 transition cursor-pointer"
                  >
                    {sending ? (
                      <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Sending...</>
                    ) : (
                      <><Send className="w-3.5 h-3.5" /> Send</>
                    )}
                  </button>
                  <button
                    onClick={() => setMode(null)}
                    className="h-9 px-3 border border-border-subtle text-xs font-medium text-text-secondary rounded-lg hover:bg-surface transition cursor-pointer"
                  >
                    Back
                  </button>
                </div>
              </div>
            )}

            {/* Sent success */}
            {sent && (
              <div className="p-6 text-center">
                <div className="w-12 h-12 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-2">
                  <Send className="w-5 h-5 text-success" />
                </div>
                <p className="text-sm font-bold text-brand-dark">Email Sent!</p>
                <p className="text-xs text-text-secondary mt-1">
                  Queued for delivery to {recruiter.name || recruiter.email}.
                </p>
                <button
                  onClick={handleClose}
                  className="mt-3 h-8 px-5 bg-brand text-white text-xs font-semibold rounded-lg hover:bg-brand-hover transition cursor-pointer"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <ApprovalModal run={activeRun} onApprove={approveRun} onCancel={cancelRun} />
    </>,
    document.body
  )
}
