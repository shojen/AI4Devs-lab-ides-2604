import { ButtonHTMLAttributes, forwardRef } from 'react';
import clsx from 'clsx';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, Props>(
  ({ variant = 'primary', loading, disabled, className, children, ...rest }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={clsx(
        'inline-flex items-center justify-center px-4 py-2 rounded-lg font-medium transition-colors shadow-sm',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
        variant === 'primary'   && 'bg-indigo-600 text-white hover:bg-indigo-700 focus-visible:outline-indigo-600',
        variant === 'secondary' && 'bg-gray-100 text-slate-700 border border-slate-300 hover:bg-slate-50 focus-visible:outline-slate-400',
        variant === 'danger'    && 'bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600',
        (disabled || loading) && 'opacity-50 cursor-not-allowed',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  ),
);
Button.displayName = 'Button';
