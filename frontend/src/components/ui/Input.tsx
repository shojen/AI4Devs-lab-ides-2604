import { InputHTMLAttributes, forwardRef } from 'react';
import clsx from 'clsx';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { error?: boolean }>(
  ({ error, className, ...rest }, ref) => (
    <input
      ref={ref}
      className={clsx(
        'w-full rounded border px-3 py-2',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
        error ? 'border-red-500 focus-visible:outline-red-500' : 'border-gray-300 focus-visible:outline-blue-500',
        className,
      )}
      {...rest}
    />
  ),
);
Input.displayName = 'Input';
