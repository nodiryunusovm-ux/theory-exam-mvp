const VARIANTS = {
  primary:   'bg-primary-600 hover:bg-primary-700 active:bg-primary-900 text-white shadow-sm',
  secondary: 'bg-surface2 hover:bg-border text-theme border border-theme',
  danger:    'bg-danger-600 hover:bg-danger-700 dark:hover:bg-danger-600 dark:hover:brightness-90 text-white shadow-sm',
  outline:   'border-2 border-primary-600 text-primary-600 hover:bg-primary-600 hover:text-white',
  ghost:     'text-theme2 hover:bg-surface2 hover:text-theme',
  success:   'bg-success-600 hover:bg-success-700 dark:hover:bg-success-600 dark:hover:brightness-90 text-white shadow-sm',
};

const SIZES = {
  xs: 'px-3 py-1.5 text-xs',
  sm: 'px-4 py-2 text-sm',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3 text-base',
  xl: 'px-8 py-4 text-lg',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  as: Component = 'button',
  className = '',
  disabled = false,
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none';

  return (
    <Component
      className={`${base} ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size]} ${className}`}
      disabled={Component === 'button' ? disabled : undefined}
      aria-disabled={disabled || undefined}
      {...props}
    >
      {children}
    </Component>
  );
}
