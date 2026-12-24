export default function Card({ className = '', padding = 'p-5', children, ...props }) {
  return (
    <div
      className={[
        'cp-surface rounded-2xl transition-colors',
        padding,
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </div>
  )
}
