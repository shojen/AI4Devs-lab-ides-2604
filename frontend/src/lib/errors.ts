import type { UseFormSetError, FieldValues } from 'react-hook-form';

interface ZodIssue { path: (string | number)[]; message: string; }

export function mapApiErrorToFormFields<T extends FieldValues>(
  details: unknown,
  setError: UseFormSetError<T>,
): void {
  if (!Array.isArray(details)) return;
  for (const issue of details as ZodIssue[]) {
    const path = issue.path.join('.') as any;
    setError(path, { type: 'server', message: issue.message });
  }
}

export function isApiErrorOfCode(err: unknown, code: string): boolean {
  return !!err && typeof err === 'object' && 'code' in (err as any) && (err as any).code === code;
}
