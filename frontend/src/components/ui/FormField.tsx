import { ReactNode, cloneElement, isValidElement, useId } from 'react';

interface Props {
  label: string;
  error?: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}

export function FormField({ label, error, required, hint, children }: Props) {
  const id = useId();
  const errId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [hint && hintId, error && errId].filter(Boolean).join(' ') || undefined;

  const child = isValidElement(children)
    ? cloneElement(children as any, { id, 'aria-describedby': describedBy, 'aria-invalid': !!error })
    : children;

  return (
    <div className="mb-3">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1">
        {label}{required && <span aria-hidden="true" className="text-red-600 ml-1">*</span>}
      </label>
      {child}
      {hint  && <p id={hintId}  className="text-xs text-slate-500 mt-1">{hint}</p>}
      {error && <p id={errId}   className="text-xs text-red-600 mt-1" role="alert">{error}</p>}
    </div>
  );
}
