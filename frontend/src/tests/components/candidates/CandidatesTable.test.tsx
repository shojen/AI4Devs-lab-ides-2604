import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CandidatesTable } from '../../../components/candidates/CandidatesTable';
import '../../../i18n';

const items = [
  { id: '1', firstName: 'Ana', lastName: 'García', email: 'a@x.com', phone: '+34 600', createdAt: '2024-01-15T00:00:00Z', cv: { originalName: 'cv.pdf', downloadUrl: '/api/v1/candidates/1/cv' } },
];

const itemNullFields = [
  { id: '2', firstName: 'Bob', lastName: 'Smith', email: 'b@x.com', phone: null, createdAt: '2024-02-20T00:00:00Z', cv: null },
];

describe('CandidatesTable', () => {
  it('renders empty state', () => {
    render(<CandidatesTable items={[]} onDelete={() => {}} />);
    expect(screen.getByText(/no hay candidatos|no candidates/i)).toBeInTheDocument();
  });

  it('renders row + download link', () => {
    render(<CandidatesTable items={items as any} onDelete={() => {}} />);
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /descargar cv|download cv/i })).toHaveAttribute('href', '/api/v1/candidates/1/cv');
  });

  it('invokes onDelete with id', async () => {
    const onDelete = jest.fn();
    render(<CandidatesTable items={items as any} onDelete={onDelete} />);
    await userEvent.click(screen.getByRole('button', { name: /borrar|delete/i }));
    expect(onDelete).toHaveBeenCalledWith('1');
  });

  it('renders phone fallback dash and no CV link when phone=null and cv=null', () => {
    render(<CandidatesTable items={itemNullFields as any} onDelete={() => {}} />);
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /descargar cv|download cv/i })).not.toBeInTheDocument();
  });
});
