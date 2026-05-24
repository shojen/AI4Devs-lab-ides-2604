import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { WorkExperienceListField } from '../../../components/candidates/WorkExperienceListField';
import '../../../i18n';

function Host() {
  const f = useForm({ defaultValues: { workExperiences: [] as any[] } });
  return <form><WorkExperienceListField control={f.control as any} register={f.register as any} errors={f.formState.errors as any} /></form>;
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
});
