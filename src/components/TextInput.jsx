export default function TextInput({ label, hint, error, className = '', ...props }) {
  const border = error ? 'border-indigo-300' : 'border-slate-200'
  const ring = error ? 'focus:border-indigo-400 focus:ring-indigo-100' : 'focus:border-slate-400 focus:ring-indigo-100'

  return (
    <label className={`block ${className}`}>
      <div className="mb-1 text-sm font-medium text-slate-800">{label}</div>
      <input
        className={`w-full rounded-xl border ${border} bg-white px-4 py-3 text-base outline-none placeholder:text-slate-400 transition-colors duration-200 focus:ring-2 ${ring}`}
        {...props}
      />
      {error ? <div className="mt-1 text-xs text-slate-700">{error}</div> : null}
      {!error && hint ? <div className="mt-1 text-xs text-slate-500">{hint}</div> : null}
    </label>
  )
}
