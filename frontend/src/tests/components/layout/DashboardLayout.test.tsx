import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import '../../../i18n';

describe('DashboardLayout', () => {
  it('renders header + nav links + outlet', () => {
    render(
      <MemoryRouter initialEntries={['/candidates']}>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route path="/candidates" element={<div>CANDS</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText('LTI ATS')).toBeInTheDocument();
    expect(screen.getByText('CANDS')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^candidatos$|^candidates$/i })).toBeInTheDocument();
  });
});
