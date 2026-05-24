import { useFieldArray, Control, FieldErrors, UseFormRegister } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormField } from '../ui/FormField';
import { Input } from '../ui/Input';
import { Textarea } from '../ui/Textarea';
import { Button } from '../ui/Button';
import type { CandidateCreateInput } from '../../schemas/candidate.schema';

interface Props {
  control: Control<CandidateCreateInput>;
  register: UseFormRegister<CandidateCreateInput>;
  errors: FieldErrors<CandidateCreateInput>;
}

export function WorkExperienceListField({ control, register, errors }: Props) {
  const { t } = useTranslation();
  const { fields, append, remove } = useFieldArray({ control, name: 'workExperiences' });

  return (
    <fieldset className="border border-slate-200 rounded-lg p-4 mb-4">
      <legend className="text-sm font-semibold text-slate-700 px-2">{t('candidates.fields.workExperience')}</legend>
      {fields.map((f, i) => (
        <div key={f.id} className="border-t border-slate-100 pt-4 first:border-t-0 first:pt-0 mb-4" data-testid={`work-row-${i}`}>
          <FormField label={t('candidates.fields.company')} error={errors.workExperiences?.[i]?.company?.message} required>
            <Input {...register(`workExperiences.${i}.company` as const)} />
          </FormField>
          <FormField label={t('candidates.fields.position')} error={errors.workExperiences?.[i]?.position?.message} required>
            <Input {...register(`workExperiences.${i}.position` as const)} />
          </FormField>
          <FormField label={t('candidates.fields.description')} error={errors.workExperiences?.[i]?.description?.message}>
            <Textarea rows={3} {...register(`workExperiences.${i}.description` as const)} />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label={t('candidates.fields.startDate')} error={errors.workExperiences?.[i]?.startDate?.message} required>
              <Input type="date" {...register(`workExperiences.${i}.startDate` as const)} />
            </FormField>
            <FormField label={t('candidates.fields.endDate')} error={errors.workExperiences?.[i]?.endDate?.message}>
              <Input type="date" {...register(`workExperiences.${i}.endDate` as const)} />
            </FormField>
          </div>
          <Button type="button" variant="secondary" onClick={() => remove(i)}>{t('common.remove')}</Button>
        </div>
      ))}
      <Button type="button" variant="secondary" onClick={() => append({ company: '', position: '', startDate: '', endDate: null, description: null } as any)}>
        {t('candidates.addExperience')}
      </Button>
    </fieldset>
  );
}
