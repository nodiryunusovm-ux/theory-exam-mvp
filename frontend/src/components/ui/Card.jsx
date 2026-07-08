export default function Card({ children, className = '', hoverable = false, onClick, ...props }) {
  const base = 'card';
  const hover = hoverable ? 'card-hover cursor-pointer' : '';

  return (
    <div
      className={`${base} ${hover} ${className}`}
      onClick={onClick}
      {...props}
    >
      {children}
    </div>
  );
}
