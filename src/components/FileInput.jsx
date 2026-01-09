export default function FileInput({ label, hint, accept = 'image/*', onFile, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <div className="mb-1 text-sm font-medium text-slate-800">{label}</div>
      <input
        type="file"
        accept={accept}
        className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-xl file:border-0 file:bg-indigo-600 file:px-4 file:py-3 file:text-sm file:font-semibold file:text-white transition-colors duration-200 hover:file:bg-indigo-500"
        onChange={(e) => {
          const file = e.target.files?.[0] ?? null
          if (onFile) onFile(file)
        }}
      />
      {hint ? <div className="mt-1 text-xs text-slate-500">{hint}</div> : null}
    </label>
  )
}
