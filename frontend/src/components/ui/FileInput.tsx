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
      className={clsx('block w-full text-sm', error ? 'text-red-600' : 'text-gray-900')}
      {...aria}
    />
  ),
);
FileInput.displayName = 'FileInput';
