export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center font-semibold uppercase tracking-widest rounded-full transition-all duration-200 focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 disabled:pointer-events-none select-none';

  const variants = {
    primary:
      'bg-dark text-surface hover:bg-dark/90 active:scale-[0.97]',
    secondary:
      'bg-transparent text-dark border-2 border-dark hover:bg-dark hover:text-surface active:scale-[0.97]',
    accent:
      'bg-primary text-white hover:bg-primary/90 active:scale-[0.97]',
    danger:
      'bg-primary text-white hover:bg-primary/90 active:scale-[0.97]',
    ghost:
      'bg-transparent text-muted hover:text-dark',
  };

  const sizes = {
    sm: 'px-4 py-1.5 text-[11px]',
    md: 'px-12 py-2.5 text-xs',
    lg: 'px-8 py-3.5 text-sm',
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
