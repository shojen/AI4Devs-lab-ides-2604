import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { candidateCreateSchema, type CandidateCreateInput } from '../../schemas/candidate.schema';
import { createCandidate } from '../../api/candidates';
import { ApiError } from '../../api/client';
import { mapApiErrorToFormFields } from '../../lib/errors';
import { FormField } from '../ui/FormField';
import { Input } from '../ui/Input';
import { Textarea } from '../ui/Textarea';
import { Button } from '../ui/Button';
import { EducationListField } from './EducationListField';
import { WorkExperienceListField } from './WorkExperienceListField';
import { CvUploadField } from './CvUploadField';
import { useToast } from '../ui/ToastProvider';

const emptyToNull = (v: string) => (v === '' ? null : v);

export function CandidateForm() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const toast = useToast();
  const [cv, setCv] = useState<File | null>(null);
  const [cvError, setCvError] = useState<string | undefined>();

  const form = useForm<CandidateCreateInput>({
    resolver: zodResolver(candidateCreateSchema),
    mode: 'onBlur',
    defaultValues: {
      firstName: '', lastName: '', email: '',
      phone: null, birthDate: null, linkedinUrl: null, notes: null,
      address: null, educations: [], workExperiences: [],
    } as any,
  });
  const { register, handleSubmit, formState: { errors, isSubmitting }, setError, control } = form;

  async function onSubmit(data: CandidateCreateInput) {
    setCvError(undefined);
    if (!cv) { setCvError(t('errors.cvType')); return; }
    try {
      const r = await createCandidate(data, cv);
      toast.success(t('candidates.created', { name: `${r.candidate.firstName} ${r.candidate.lastName}` }));
      nav('/candidates');
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'VALIDATION_ERROR') mapApiErrorToFormFields(err.details, setError as any);
        else if (err.code === 'EMAIL_TAKEN')          setError('email', { message: t('validation.emailTaken') });
        else if (err.code === 'PAYLOAD_TOO_LARGE')    setCvError(t('errors.cvTooLarge'));
        else if (err.code === 'UNSUPPORTED_MEDIA_TYPE') setCvError(t('errors.cvType'));
        else                                          toast.error(t('errors.generic'));
      } else toast.error(t('errors.network'));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-2xl">
      <div className="grid grid-cols-2 gap-3">
        <FormField label={t('candidates.fields.firstName')} required error={errors.firstName?.message}><Input {...register('firstName')} /></FormField>
        <FormField label={t('candidates.fields.lastName')}  required error={errors.lastName?.message}><Input  {...register('lastName')} /></FormField>
      </div>
      <FormField label={t('candidates.fields.email')} required error={errors.email?.message}><Input type="email" {...register('email')} /></FormField>
      <FormField label={t('candidates.fields.phone')} error={errors.phone?.message}><Input {...register('phone', { setValueAs: emptyToNull })} /></FormField>
      <FormField label={t('candidates.fields.birthDate')} error={errors.birthDate?.message}><Input type="date" {...register('birthDate', { setValueAs: emptyToNull })} /></FormField>
      <FormField label={t('candidates.fields.linkedinUrl')} error={errors.linkedinUrl?.message}><Input type="url" {...register('linkedinUrl', { setValueAs: emptyToNull })} /></FormField>

      <fieldset className="border rounded p-3 mb-4">
        <legend className="text-base font-semibold px-2">{t('candidates.fields.address')}</legend>
        <FormField label={t('candidates.fields.street')} error={errors.address?.street?.message}><Input {...register('address.street', { setValueAs: emptyToNull })} /></FormField>
        <div className="grid grid-cols-3 gap-2">
          <FormField label={t('candidates.fields.city')}       error={errors.address?.city?.message}><Input        {...register('address.city', { setValueAs: emptyToNull })} /></FormField>
          <FormField label={t('candidates.fields.postalCode')} error={errors.address?.postalCode?.message}><Input  {...register('address.postalCode', { setValueAs: emptyToNull })} /></FormField>
          <FormField label={t('candidates.fields.country')}    error={errors.address?.country?.message}><Input     {...register('address.country', { setValueAs: emptyToNull })} /></FormField>
        </div>
      </fieldset>

      <EducationListField      control={control} register={register} errors={errors} />
      <WorkExperienceListField control={control} register={register} errors={errors} />

      <FormField label={t('candidates.fields.notes')} error={errors.notes?.message}><Textarea rows={3} {...register('notes', { setValueAs: emptyToNull })} /></FormField>

      <CvUploadField value={cv} onChange={setCv} externalError={cvError} />

      <div className="flex gap-2 mt-4">
        <Button type="submit" loading={isSubmitting}>{t('common.save')}</Button>
        <Button type="button" variant="secondary" onClick={() => nav('/candidates')}>{t('common.cancel')}</Button>
      </div>
    </form>
  );
}
