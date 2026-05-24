import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';

export function DashboardPage() {
  const { t } = useTranslation();
  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">LTI ATS</h2>
      <p className="mb-4 text-gray-600">{t('candidates.title')}</p>
      <Link to="/candidates/new">
        <Button>{t('candidates.addButton')}</Button>
      </Link>
    </div>
  );
}
