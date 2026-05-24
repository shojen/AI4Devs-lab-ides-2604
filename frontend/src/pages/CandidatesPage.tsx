import { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { listCandidates, deleteCandidate, type CandidateListResponse } from '../api/candidates';
import { ApiError } from '../api/client';
import { CandidatesTable } from '../components/candidates/CandidatesTable';
import { Pagination } from '../components/ui/Pagination';
import { useToast } from '../components/ui/ToastProvider';
import { useConfirm } from '../components/ui/ConfirmDialog';

export function CandidatesPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const confirm = useConfirm();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<CandidateListResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (p: number) => {
    setLoading(true);
    try { setData(await listCandidates({ page: p, pageSize: 10 })); }
    catch { toast.error(t('errors.generic')); }
    finally { setLoading(false); }
  }, [toast, t]);

  useEffect(() => { load(page); }, [page, load]);

  async function handleDelete(id: string) {
    const ok = await confirm({
      title: t('candidates.deleteTitle'),
      message: t('candidates.deleteWarning'),
      confirmLabel: t('common.delete'),
      cancelLabel: t('common.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteCandidate(id);
      toast.success(t('candidates.deleted'));
      load(page);
    } catch (err) {
      if (err instanceof ApiError) toast.error(t('errors.generic'));
      else toast.error(t('errors.network'));
    }
  }

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">{t('candidates.title')}</h2>
      {loading && <p>{t('common.loading')}</p>}
      {data && (
        <>
          <CandidatesTable items={data.items} onDelete={handleDelete} />
          <div className="mt-3">
            <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
          </div>
        </>
      )}
    </div>
  );
}
