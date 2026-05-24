import { useFieldArray, Control, FieldErrors, UseFormRegister } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormField } from '../ui/FormField';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import type { CandidateCreateInput } from '../../schemas/candidate.schema';

interface Props {
  control: Control<CandidateCreateInput>;
  register: UseFormRegister<CandidateCreateInput>;
  errors: FieldErrors<CandidateCreateInput>;
}

export function EducationListField({ control, register, errors }: Props) {
  const { t } = useTranslation();
  const { fields, append, remove } = useFieldArray({ control, name: 'educations' });

  return (
    <fieldset className="border border-slate-200 rounded-lg p-4 mb-4">
      <legend className="text-sm font-semibold text-slate-700 px-2">{t('candidates.fields.education')}</legend>
      {fields.map((f, i) => (
        <div key={f.id} className="border-t border-slate-100 pt-4 first:border-t-0 first:pt-0 mb-4" data-testid={`edu-row-${i}`}>
          <FormField label={t('candidates.fields.institution')} error={errors.educations?.[i]?.institution?.message} required>
            <Input {...register(`educations.${i}.institution` as const)} />
          </FormField>
          <FormField label={t('candidates.fields.degree')} error={errors.educations?.[i]?.degree?.message} required>
            <Input {...register(`educations.${i}.degree` as const)} />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label={t('candidates.fields.startDate')} error={errors.educations?.[i]?.startDate?.message} required>
              <Input type="date" {...register(`educations.${i}.startDate` as const)} />
            </FormField>
            <FormField label={t('candidates.fields.endDate')} error={errors.educations?.[i]?.endDate?.message}>
              <Input type="date" {...register(`educations.${i}.endDate` as const)} />
            </FormField>
          </div>
          <Button type="button" variant="secondary" onClick={() => remove(i)}>{t('common.remove')}</Button>
        </div>
      ))}
      <Button type="button" variant="secondary" onClick={() => append({ institution: '', degree: '', startDate: '', endDate: null } as any)}>
        {t('candidates.addEducation')}
      </Button>
    </fieldset>
  );
}
