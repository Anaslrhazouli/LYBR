export function Textarea({
  label,
  error,
  className = '',
  ...props
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-xs font-semibold uppercase tracking-widest text-muted">
          {label}
        </label>
      )}
      <textarea
        className={`w-full px-4 py-3 rounded-xl border-2 border-ink/10 bg-surface text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none transition-colors resize-y min-h-28 ${
          error ? 'border-coral' : ''
        } ${className}`}
        {...props}
      />
      {error && <span className="text-xs text-coral">{error}</span>}
    </div>
  );
}
