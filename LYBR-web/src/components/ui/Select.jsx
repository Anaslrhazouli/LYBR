export function Select({
  label,
  error,
  children,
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
      <select
        className={`w-full appearance-none px-4 py-3 rounded-xl border-2 border-ink/10 bg-surface text-ink focus:border-primary focus:outline-none transition-colors cursor-pointer ${
          error ? 'border-coral' : ''
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <span className="text-xs text-coral">{error}</span>}
    </div>
  );
}
