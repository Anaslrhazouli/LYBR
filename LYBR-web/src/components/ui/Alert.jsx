export function Alert({ children, variant = 'error', className = '' }) {
  const variants = {
    error: 'bg-coral/10 border-coral text-coral',
    success: 'bg-success/10 border-success text-success',
    info: 'bg-accent/10 border-accent text-ink',
    warning: 'bg-warning/10 border-warning text-ink',
  };

  return (
    <div
      className={`px-4 py-3 border-l-4 rounded-xl text-sm font-medium ${variants[variant]} ${className}`}
    >
      {children}
    </div>
  );
}
