import { createContext, useCallback, useContext, useState, ReactNode } from 'react';
import clsx from 'clsx';

type ToastKind = 'success' | 'error';
interface ToastEntry { id: number; kind: ToastKind; message: string; }
interface ToastApi { success(msg: string): void; error(msg: string): void; }

const ToastCtx = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastEntry[]>([]);
  const dismiss = (id: number) => setItems(prev => prev.filter(t => t.id !== id));

  const push = useCallback((kind: ToastKind, message: string) => {
    const id = Date.now() + Math.random();
    setItems(prev => [...prev, { id, kind, message }]);
    setTimeout(() => dismiss(id), 4000);
  }, []);

  const api: ToastApi = {
    success: (m) => push('success', m),
    error:   (m) => push('error',   m),
  };

  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div aria-live="polite" className="fixed top-4 right-4 space-y-2 z-50">
        {items.map(t => (
          <div
            key={t.id}
            role={t.kind === 'error' ? 'alert' : 'status'}
            className={clsx('px-4 py-3 rounded shadow text-white', t.kind === 'success' ? 'bg-green-600' : 'bg-red-600')}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
