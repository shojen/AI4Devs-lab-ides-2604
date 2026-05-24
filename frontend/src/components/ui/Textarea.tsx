import { TextareaHTMLAttributes, forwardRef } from 'react';
import clsx from 'clsx';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: boolean }>(
  ({ error, className, ...rest }, ref) => (
    <textarea
      ref={ref}
      className={clsx('w-full rounded border px-3 py-2', error ? 'border-red-500' : 'border-gray-300', className)}
      {...rest}
    />
  ),
);
Textarea.displayName = 'Textarea';
