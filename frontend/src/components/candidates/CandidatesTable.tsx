import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';
import { formatDate } from '../../lib/format';
import type { CandidateListItem } from '../../api/candidates';

interface Props {
  items: CandidateListItem[];
  onDelete: (id: string) => void;
}

export function CandidatesTable({ items, onDelete }: Props) {
  const { t, i18n } = useTranslation();
  if (items.length === 0) {
    return (
      <div className="py-16 flex flex-col items-center gap-2 text-center">
        <p className="text-slate-500 text-sm">{t('candidates.table.empty')}</p>
      </div>
    );
  }
  const locale = i18n.language === 'es' ? 'es-ES' : 'en-US';
  return (
    <table className="min-w-full text-sm">
      <thead>
        <tr className="bg-slate-50 border-b border-slate-200">
          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">{t('candidates.fields.firstName')}</th>
          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">{t('candidates.fields.lastName')}</th>
          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">{t('candidates.fields.email')}</th>
          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">{t('candidates.fields.phone')}</th>
          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">{t('candidates.table.createdAt')}</th>
          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">{t('candidates.table.actions')}</th>
        </tr>
      </thead>
      <tbody>
        {items.map(c => (
          <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
            <td className="px-4 py-3 text-sm text-slate-700">{c.firstName}</td>
            <td className="px-4 py-3 text-sm text-slate-700">{c.lastName}</td>
            <td className="px-4 py-3 text-sm text-slate-700">{c.email}</td>
            <td className="px-4 py-3 text-sm text-slate-700">{c.phone ?? '—'}</td>
            <td className="px-4 py-3 text-sm text-slate-700">{formatDate(c.createdAt, locale)}</td>
            <td className="px-4 py-3 flex items-center gap-2">
              {c.cv && (
                <a href={c.cv.downloadUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-700 font-medium text-sm">
                  {t('candidates.table.downloadCv')}
                </a>
              )}
              <Button variant="danger" onClick={() => onDelete(c.id)} className="text-xs px-2 py-1">{t('common.delete')}</Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
