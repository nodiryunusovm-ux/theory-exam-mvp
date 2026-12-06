const TONES = {
  primary: 'bg-primary-100 text-primary-700 dark:text-primary-300',
  danger:  'bg-danger-100 text-danger-700',
  success: 'bg-success-100 text-success-700',
  warning: 'bg-warning-100 text-warning-700',
  // Premium (amber)
  signal:  'bg-warning-100 text-warning-700',
  neutral: 'bg-surface2 text-theme2 border border-theme',
};

export default function Badge({ children, tone = 'neutral', className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone] || TONES.neutral} ${className}`}>
      {children}
    </span>
  );
}
