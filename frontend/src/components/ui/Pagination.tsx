import { useTranslation } from 'react-i18next';
import clsx from 'clsx';

interface Props { page: number; totalPages: number; onPageChange: (p: number) => void; }

function pages(current: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out: (number | '…')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) out.push('…');
  for (let i = start; i <= end; i++) out.push(i);
  if (end < total - 1) out.push('…');
  out.push(total);
  return out;
}

export function Pagination({ page, totalPages, onPageChange }: Props) {
  const { t } = useTranslation();
  if (totalPages <= 1) return null;
  return (
    <nav aria-label={t('pagination.page')} className="flex items-center gap-1">
      <button
        onClick={() => onPageChange(page - 1)} disabled={page <= 1}
        className="px-2 py-1 rounded disabled:opacity-50"
        aria-label={t('pagination.previous')}
      >←</button>
      {pages(page, totalPages).map((p, i) =>
        p === '…'
          ? <span key={`e${i}`} className="px-2">…</span>
          : (
            <button
              key={p}
              onClick={() => onPageChange(p)}
              aria-current={p === page ? 'page' : undefined}
              className={clsx('px-3 py-1 rounded', p === page ? 'bg-blue-600 text-white' : 'hover:bg-gray-100')}
            >{p}</button>
          )
      )}
      <button
        onClick={() => onPageChange(page + 1)} disabled={page >= totalPages}
        className="px-2 py-1 rounded disabled:opacity-50"
        aria-label={t('pagination.next')}
      >→</button>
    </nav>
  );
}
