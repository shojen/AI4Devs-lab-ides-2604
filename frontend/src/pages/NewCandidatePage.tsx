import { useTranslation } from 'react-i18next';
import { CandidateForm } from '../components/candidates/CandidateForm';

export function NewCandidatePage() {
  const { t } = useTranslation();
  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">{t('candidates.addTitle')}</h2>
      <CandidateForm />
    </div>
  );
}
