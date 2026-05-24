import { InputHTMLAttributes, forwardRef } from 'react';
import clsx from 'clsx';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { error?: boolean }>(
  ({ error, className, ...rest }, ref) => (
    <input
      ref={ref}
      className={clsx(
        'w-full rounded-lg border px-3 py-2 text-sm shadow-sm placeholder:text-slate-400',
        'focus:outline-none focus:ring-2',
        error
          ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
          : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-200',
        className,
      )}
      {...rest}
    />
  ),
);
Input.displayName = 'Input';
