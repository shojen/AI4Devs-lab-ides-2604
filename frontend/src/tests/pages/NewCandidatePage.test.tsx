import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NewCandidatePage } from '../../pages/NewCandidatePage';
import { ToastProvider } from '../../components/ui/ToastProvider';
import '../../i18n';

it('renders the form heading', () => {
  render(<MemoryRouter><ToastProvider><NewCandidatePage /></ToastProvider></MemoryRouter>);
  expect(screen.getByRole('heading', { name: /añadir candidato|add candidate/i })).toBeInTheDocument();
});
