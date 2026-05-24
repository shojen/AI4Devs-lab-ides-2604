import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FormField } from '../ui/FormField';
import { FileInput } from '../ui/FileInput';
import { formatBytes } from '../../lib/format';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ['.pdf', '.docx'];

interface Props {
  value: File | null;
  onChange: (file: File | null) => void;
  externalError?: string;
}

export function CvUploadField({ value, onChange, externalError }: Props) {
  const { t } = useTranslation();
  const [clientError, setClientError] = useState<string | undefined>();

  const handle = (file: File | null) => {
    setClientError(undefined);
    if (!file) { onChange(null); return; }
    const name = file.name.toLowerCase();
    if (!ALLOWED.some(ext => name.endsWith(ext))) {
      setClientError(t('errors.cvType'));
      onChange(null);
      return;
    }
    if (file.size > MAX_BYTES) {
      setClientError(t('errors.cvTooLarge'));
      onChange(null);
      return;
    }
    onChange(file);
  };

  const error = clientError ?? externalError;
  return (
    <>
      <FormField label={t('candidates.fields.cv')} required error={error}>
        <FileInput accept=".pdf,.docx" onFileSelected={handle} error={!!error} />
      </FormField>
      {value && <p className="text-xs text-gray-600 -mt-2 mb-3">{value.name} — {formatBytes(value.size)}</p>}
    </>
  );
}
