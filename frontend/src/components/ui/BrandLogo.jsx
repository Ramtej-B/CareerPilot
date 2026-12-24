export default function BrandLogo({ collapsed = false, size = 'md', showTagline = false }) {
  const iconBox = size === 'lg' ? 'h-10 w-10 rounded-xl' : size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl'
  const svgSize = size === 'lg' ? 'h-5.5 w-5.5' : size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'
  const textSize = size === 'lg' ? 'text-lg' : size === 'sm' ? 'text-sm' : 'text-base'

  return (
    <div className="flex items-center gap-2.5 overflow-hidden">
      <div
        className={`flex shrink-0 items-center justify-center bg-indigo-600 text-white shadow-sm dark:bg-indigo-500 ${iconBox}`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={svgSize}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9.5" opacity="0.85" />
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" fill="currentColor" fillOpacity="0.25" />
          <circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none" />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <span className={`block truncate font-bold tracking-tight text-gray-900 dark:text-gray-100 ${textSize}`}>
            CareerPilot
          </span>
          {showTagline && (
            <span className="block truncate text-[11px] text-gray-500 dark:text-slate-400">
              Your career guide
            </span>
          )}
        </div>
      )}
    </div>
  )
}
