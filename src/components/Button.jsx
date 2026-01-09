export default function Button({
  as: As = 'button',
  variant = 'primary',
  className = '',
  prefetch,
  onMouseEnter,
  onFocus,
  onTouchStart,
  ...props
}) {
  const base =
    'inline-flex min-h-12 items-center justify-center rounded-xl px-5 py-2 text-sm font-semibold transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60'

  const styles =
    variant === 'primary'
      ? 'bg-indigo-600 text-white hover:bg-indigo-500'
      : variant === 'secondary'
        ? 'bg-white text-slate-900 border border-slate-200 hover:bg-slate-50'
        : 'bg-slate-100 text-slate-900 hover:bg-slate-200'

  return (
    <As
      className={`${base} ${styles} ${className}`}
      onMouseEnter={(e) => {
        if (typeof prefetch === 'function') prefetch()
        if (onMouseEnter) onMouseEnter(e)
      }}
      onFocus={(e) => {
        if (typeof prefetch === 'function') prefetch()
        if (onFocus) onFocus(e)
      }}
      onTouchStart={(e) => {
        if (typeof prefetch === 'function') prefetch()
        if (onTouchStart) onTouchStart(e)
      }}
      {...props}
    />
  )
}
