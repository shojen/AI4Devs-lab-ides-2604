import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';

export function DashboardPage() {
  const { t } = useTranslation();
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900">LTI ATS</h2>
        <p className="text-sm text-slate-500 mt-1">{t('dashboard.subtitle', 'Applicant Tracking System')}</p>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 flex flex-col items-start gap-4">
        <div className="h-12 w-12 rounded-xl bg-indigo-50 grid place-items-center">
          <span className="text-2xl font-bold text-indigo-600">L</span>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-slate-900">{t('candidates.title')}</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md">
            {t('dashboard.description', 'Manage your candidate pipeline. Add, review, and track applicants all in one place.')}
          </p>
        </div>
        <Link to="/candidates/new">
          <Button>{t('candidates.addButton')}</Button>
        </Link>
      </div>
    </div>
  );
}
