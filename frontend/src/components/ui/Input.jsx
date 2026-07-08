import { forwardRef, useId } from 'react';

const Input = forwardRef(function Input(
  { label, error, hint, type = 'text', className = '', id, icon, ...props },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-semibold text-theme2">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-theme3">
            {icon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          type={type}
          aria-invalid={!!error}
          className={`w-full rounded-md border bg-surface px-4 py-2.5 text-theme placeholder:text-theme3
            outline-none transition-colors duration-150
            ${icon ? 'pl-10' : ''}
            ${error
              ? 'border-danger-500 focus:border-danger-500 focus:ring-1 focus:ring-danger-500'
              : 'border-theme focus:border-primary-500 focus:ring-1 focus:ring-primary-500'
            } ${className}`}
          {...props}
        />
      </div>
      {error && (
        <p className="text-sm font-medium text-danger-500" role="alert">{error}</p>
      )}
      {hint && !error && (
        <p className="text-xs text-theme3">{hint}</p>
      )}
    </div>
  );
});

export default Input;
