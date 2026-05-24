import { useTranslation } from 'react-i18next';
import { CandidateForm } from '../components/candidates/CandidateForm';

export function NewCandidatePage() {
  const { t } = useTranslation();
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900">{t('candidates.addTitle')}</h2>
        <p className="text-sm text-slate-500 mt-1">{t('candidates.addSubtitle', 'Fill in the candidate details below.')}</p>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <CandidateForm />
      </div>
    </div>
  );
}
