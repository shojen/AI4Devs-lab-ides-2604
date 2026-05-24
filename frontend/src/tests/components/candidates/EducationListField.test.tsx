import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { EducationListField } from '../../../components/candidates/EducationListField';
import '../../../i18n';

function Host() {
  const f = useForm({ defaultValues: { educations: [] as any[] } });
  return <form><EducationListField control={f.control as any} register={f.register as any} errors={f.formState.errors as any} /></form>;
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
});
