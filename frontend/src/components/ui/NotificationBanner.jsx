import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'

const STYLES = {
  info: {
    wrap: 'bg-indigo-50 border-indigo-200 text-indigo-900 dark:bg-indigo-500/12 dark:border-indigo-500/30 dark:text-indigo-200',
    icon: 'text-indigo-600 dark:text-indigo-400',
    Icon: Info,
  },
  success: {
    wrap: 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-500/12 dark:border-emerald-500/30 dark:text-emerald-200',
    icon: 'text-emerald-600 dark:text-emerald-400',
    Icon: CheckCircle2,
  },
  warning: {
    wrap: 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-500/12 dark:border-amber-500/30 dark:text-amber-200',
    icon: 'text-amber-600 dark:text-amber-400',
    Icon: AlertTriangle,
  },
  error: {
    wrap: 'bg-red-50 border-red-200 text-red-900 dark:bg-red-500/12 dark:border-red-500/30 dark:text-red-200',
    icon: 'text-red-600 dark:text-red-400',
    Icon: AlertCircle,
  },
}

export default function NotificationBanner({ tone = 'info', title, children, onDismiss, className = '' }) {
  const cfg = STYLES[tone] || STYLES.info
  const Icon = cfg.Icon

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={[
        'flex items-start gap-3 rounded-xl border px-4 py-3 text-sm',
        cfg.wrap,
        className,
      ].join(' ')}
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${cfg.icon}`} />
      <div className="min-w-0 flex-1 text-xs leading-relaxed sm:text-[13px]">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? 'mt-0.5 opacity-90' : ''}>{children}</div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 opacity-70 transition-opacity hover:opacity-100"
          aria-label="Dismiss notification"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}
