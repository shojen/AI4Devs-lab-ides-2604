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
    return <p className="text-gray-500">{t('candidates.table.empty')}</p>;
  }
  const locale = i18n.language === 'es' ? 'es-ES' : 'en-US';
  return (
    <table className="min-w-full text-sm">
      <thead>
        <tr className="text-left border-b">
          <th className="py-2">{t('candidates.fields.firstName')}</th>
          <th className="py-2">{t('candidates.fields.lastName')}</th>
          <th className="py-2">{t('candidates.fields.email')}</th>
          <th className="py-2">{t('candidates.fields.phone')}</th>
          <th className="py-2">{t('candidates.table.createdAt')}</th>
          <th className="py-2">{t('candidates.table.actions')}</th>
        </tr>
      </thead>
      <tbody>
        {items.map(c => (
          <tr key={c.id} className="border-b">
            <td className="py-2">{c.firstName}</td>
            <td className="py-2">{c.lastName}</td>
            <td className="py-2">{c.email}</td>
            <td className="py-2">{c.phone ?? '—'}</td>
            <td className="py-2">{formatDate(c.createdAt, locale)}</td>
            <td className="py-2 flex gap-2">
              {c.cv && (
                <a href={c.cv.downloadUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">
                  {t('candidates.table.downloadCv')}
                </a>
              )}
              <Button variant="danger" onClick={() => onDelete(c.id)}>{t('common.delete')}</Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
