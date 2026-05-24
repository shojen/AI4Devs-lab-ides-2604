import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { WorkExperienceListField } from '../../../components/candidates/WorkExperienceListField';
import { candidateCreateSchema } from '../../../schemas/candidate.schema';
import '../../../i18n';

function Host() {
  const f = useForm({ defaultValues: { workExperiences: [] as any[] } });
  return <form><WorkExperienceListField control={f.control as any} register={f.register as any} errors={f.formState.errors as any} /></form>;
}

function HostWithValidation() {
  const f = useForm({
    resolver: zodResolver(candidateCreateSchema),
    defaultValues: { firstName: 'A', lastName: 'B', email: 'a@b.com', educations: [], workExperiences: [{ company: '', position: '', startDate: '', endDate: null, description: null }] as any[] },
  });
  return (
    <form onSubmit={f.handleSubmit(() => {})}>
      <WorkExperienceListField control={f.control as any} register={f.register as any} errors={f.formState.errors as any} />
      <button type="submit">Submit</button>
    </form>
  );
}

describe('WorkExperienceListField', () => {
  it('starts empty', () => {
    render(<Host />);
    expect(screen.queryByTestId('work-row-0')).not.toBeInTheDocument();
  });
  it('append adds a row', async () => {
    render(<Host />);
    await userEvent.click(screen.getByRole('button', { name: /añadir experiencia|add experience/i }));
    expect(screen.getByTestId('work-row-0')).toBeInTheDocument();
  });
  it('remove drops a row', async () => {
    render(<Host />);
    await userEvent.click(screen.getByRole('button', { name: /añadir experiencia|add experience/i }));
    await userEvent.click(screen.getByRole('button', { name: /quitar|remove/i }));
    expect(screen.queryByTestId('work-row-0')).not.toBeInTheDocument();
  });
  it('shows validation errors on required fields when submitted empty', async () => {
    render(<HostWithValidation />);
    await userEvent.click(screen.getByRole('button', { name: /submit/i }));
    expect(await screen.findAllByRole('alert')).not.toHaveLength(0);
  });
});
