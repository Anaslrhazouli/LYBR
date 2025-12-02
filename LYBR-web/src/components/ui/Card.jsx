export function Card({ children, className = '' }) {
  return (
    <div
      className={`bg-surface-raised border border-ink/10 rounded-3xl shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

Card.Header = function CardHeader({ children, className = '' }) {
  return (
    <div className={`px-6 py-5 border-b border-ink/10 ${className}`}>
      {children}
    </div>
  );
};

Card.Body = function CardBody({ children, className = '' }) {
  return <div className={`px-6 py-5 ${className}`}>{children}</div>;
};

Card.Footer = function CardFooter({ children, className = '' }) {
  return (
    <div className={`px-6 py-4 border-t border-ink/10 bg-surface/40 rounded-b-3xl ${className}`}>
      {children}
    </div>
  );
};
