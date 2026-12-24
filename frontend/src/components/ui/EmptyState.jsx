export default function EmptyState({ icon: Icon, title, description, action, className = '' }) {
  return (
    <div
      className={[
        'cp-surface mx-auto flex max-w-xl flex-col items-center rounded-2xl px-6 py-12 text-center',
        className,
      ].join(' ')}
    >
      {Icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{title}</h2>
      {description && (
        <p className="mt-2 max-w-md text-sm leading-relaxed text-gray-600 dark:text-slate-400">
          {description}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
