import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DashboardPage } from '../../pages/DashboardPage';
import '../../i18n';

it('renders add candidate link', () => {
  render(<MemoryRouter><DashboardPage /></MemoryRouter>);
  expect(screen.getByRole('link', { name: /añadir candidato|add candidate/i })).toHaveAttribute('href', '/candidates/new');
});
