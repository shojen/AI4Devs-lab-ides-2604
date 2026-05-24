import { createContext, ReactNode, useCallback, useContext, useRef, useState, useEffect } from 'react';
import { Button } from './Button';

interface ConfirmOptions {
  title: string; message: string;
  confirmLabel?: string; cancelLabel?: string;
  variant?: 'default' | 'danger';
}
type Resolver = (ok: boolean) => void;

interface ConfirmApi { (opts: ConfirmOptions): Promise<boolean>; }
const ConfirmCtx = createContext<ConfirmApi | null>(null);

export function ConfirmDialogProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ opts: ConfirmOptions; resolve: Resolver } | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  const confirm = useCallback<ConfirmApi>((opts) => new Promise<boolean>((resolve) => {
    lastFocus.current = document.activeElement as HTMLElement | null;
    setState({ opts, resolve });
  }), []);

  useEffect(() => {
    if (!state) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { state.resolve(false); setState(null); }
    };
    document.addEventListener('keydown', onKey);
    setTimeout(() => dialogRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus(), 0);
    return () => {
      document.removeEventListener('keydown', onKey);
      lastFocus.current?.focus();
    };
  }, [state]);

  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      {state && (
        <div
          data-testid="confirm-backdrop"
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50"
          onClick={() => { state.resolve(false); setState(null); }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            className="bg-white rounded-xl shadow-xl p-6 max-w-md w-full mx-4"
            onClick={e => e.stopPropagation()}
          >
            <h2 id="confirm-title" className="text-lg font-semibold text-slate-900 mb-2">{state.opts.title}</h2>
            <p id="confirm-message" className="text-sm text-slate-600 mb-6">{state.opts.message}</p>
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => { state.resolve(false); setState(null); }}>
                {state.opts.cancelLabel ?? 'Cancel'}
              </Button>
              <Button
                variant={state.opts.variant === 'danger' ? 'danger' : 'primary'}
                onClick={() => { state.resolve(true); setState(null); }}
                data-autofocus
              >
                {state.opts.confirmLabel ?? 'Confirm'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </ConfirmCtx.Provider>
  );
}

export function useConfirm() {
  const c = useContext(ConfirmCtx);
  if (!c) throw new Error('useConfirm must be used within ConfirmDialogProvider');
  return c;
}
