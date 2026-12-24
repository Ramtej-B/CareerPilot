export default function PageHeader({ title, description, actions, className = '' }) {
  return (
    <div
      className={[
        'flex flex-col justify-between gap-4 sm:flex-row sm:items-center',
        className,
      ].join(' ')}
    >
      <div className="min-w-0">
        <h2 className="text-xl font-bold tracking-tight text-gray-900 dark:text-gray-100 sm:text-2xl">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  )
}
