import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { EducationListField } from '../../../components/candidates/EducationListField';
import { candidateCreateSchema } from '../../../schemas/candidate.schema';
import '../../../i18n';

function Host() {
  const f = useForm({ defaultValues: { educations: [] as any[] } });
  return <form><EducationListField control={f.control as any} register={f.register as any} errors={f.formState.errors as any} /></form>;
}

function HostWithValidation() {
  const f = useForm({
    resolver: zodResolver(candidateCreateSchema),
    defaultValues: { firstName: 'A', lastName: 'B', email: 'a@b.com', educations: [{ institution: '', degree: '', startDate: '', endDate: null }] as any[], workExperiences: [] },
  });
  return (
    <form onSubmit={f.handleSubmit(() => {})}>
      <EducationListField control={f.control as any} register={f.register as any} errors={f.formState.errors as any} />
      <button type="submit">Submit</button>
    </form>
  );
}

describe('EducationListField', () => {
  it('starts empty', () => {
    render(<Host />);
    expect(screen.queryByTestId('edu-row-0')).not.toBeInTheDocument();
  });
  it('append adds a row', async () => {
    render(<Host />);
    await userEvent.click(screen.getByRole('button', { name: /añadir educación|add education/i }));
    expect(screen.getByTestId('edu-row-0')).toBeInTheDocument();
  });
  it('remove drops a row', async () => {
    render(<Host />);
    await userEvent.click(screen.getByRole('button', { name: /añadir educación|add education/i }));
    await userEvent.click(screen.getByRole('button', { name: /quitar|remove/i }));
    expect(screen.queryByTestId('edu-row-0')).not.toBeInTheDocument();
  });
  it('shows validation errors on required fields when submitted empty', async () => {
    render(<HostWithValidation />);
    await userEvent.click(screen.getByRole('button', { name: /submit/i }));
    expect(await screen.findAllByRole('alert')).not.toHaveLength(0);
  });
});
