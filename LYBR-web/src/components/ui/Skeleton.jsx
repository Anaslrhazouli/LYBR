export function Skeleton({ className = '', rounded = 'rounded-lg', ...props }) {
  return (
    <div
      className={`animate-pulse bg-dark/8 ${rounded} ${className}`}
      {...props}
    />
  );
}
