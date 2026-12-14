import { Loader2, CheckCircle2, XCircle, X } from 'lucide-react'

const STATUS_CONFIG = {
  pending:   { label: 'Waiting for approval', color: 'text-warning', bg: 'bg-warning/10 border-warning/20' },
  approved:  { label: 'Approved, starting...', color: 'text-brand', bg: 'bg-brand-light border-brand/20' },
  running:   { label: 'Agent is working...', color: 'text-brand', bg: 'bg-brand-light border-brand/20' },
  completed: { label: 'Completed', color: 'text-success', bg: 'bg-success/10 border-success/20' },
  failed:    { label: 'Failed', color: 'text-error', bg: 'bg-error/10 border-error/20' },
  cancelled: { label: 'Cancelled', color: 'text-text-tertiary', bg: 'bg-surface border-border-subtle' },
}

export default function AgentStatus({ run, onDismiss }) {
  if (!run) return null

  const cfg = STATUS_CONFIG[run.status] || STATUS_CONFIG.pending
  const isActive = ['pending', 'approved', 'running'].includes(run.status)
  const calls = run.tool_calls || []

  return (
    <div className={`mt-4 rounded-xl p-4 border ${cfg.bg}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isActive && <Loader2 className={`w-4 h-4 animate-spin ${cfg.color}`} />}
          {run.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-success" />}
          {run.status === 'failed' && <XCircle className="w-4 h-4 text-error" />}
          <span className={`text-sm font-semibold ${cfg.color}`}>{cfg.label}</span>
        </div>
        {!isActive && onDismiss && (
          <button onClick={onDismiss} className="text-text-tertiary hover:text-brand-dark transition cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {calls.length > 0 && (
        <div className="mt-2 space-y-1">
          {calls.map((c, i) => (
            <div key={i} className="text-xs text-text-secondary flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-40 shrink-0" />
              <span className="font-medium">{c.tool_name}</span>
              {c.duration_ms != null && <span className="text-text-tertiary">({c.duration_ms}ms)</span>}
              {c.output_data?.status && <span>— {c.output_data.status}</span>}
            </div>
          ))}
        </div>
      )}

      {run.status === 'failed' && run.error_message && (
        <p className="mt-2 text-xs text-error">{run.error_message}</p>
      )}
    </div>
  )
}
