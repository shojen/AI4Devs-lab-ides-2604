import { ChangeEvent, forwardRef } from 'react';
import clsx from 'clsx';

interface Props {
  id?: string;
  accept?: string;
  onFileSelected: (file: File | null) => void;
  error?: boolean;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
}

export const FileInput = forwardRef<HTMLInputElement, Props>(
  ({ id, accept, onFileSelected, error, ...aria }, ref) => (
    <input
      ref={ref}
      id={id}
      type="file"
      accept={accept}
      onChange={(e: ChangeEvent<HTMLInputElement>) => onFileSelected(e.target.files?.[0] ?? null)}
      className={clsx(
        'block w-full text-sm',
        'file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium',
        'file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100',
        error ? 'text-red-600' : 'text-slate-700',
      )}
      {...aria}
    />
  ),
);
FileInput.displayName = 'FileInput';
