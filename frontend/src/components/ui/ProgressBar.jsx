const FILL_TONES = {
  indigo: 'bg-indigo-600 dark:bg-indigo-500',
  green: 'bg-emerald-600 dark:bg-emerald-500',
  amber: 'bg-amber-500',
  red: 'bg-red-600 dark:bg-red-500',
}

export default function ProgressBar({ value = 0, tone = 'indigo', height = 'h-2', className = '', label }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <div className={className}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-medium text-gray-600 dark:text-slate-400">{label}</span>
          <span className="font-semibold text-gray-900 dark:text-gray-100">{Math.round(pct)}%</span>
        </div>
      )}
      <div
        className={`w-full overflow-hidden rounded-full bg-gray-200/80 dark:bg-slate-800 ${height}`}
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${FILL_TONES[tone] || FILL_TONES.indigo}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
