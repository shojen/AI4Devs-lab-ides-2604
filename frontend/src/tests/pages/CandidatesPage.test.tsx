import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../msw/server';
import { CandidatesPage } from '../../pages/CandidatesPage';
import { ToastProvider } from '../../components/ui/ToastProvider';
import { ConfirmDialogProvider } from '../../components/ui/ConfirmDialog';
import '../../i18n';

function wrap() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <ConfirmDialogProvider>
          <CandidatesPage />
        </ConfirmDialogProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('CandidatesPage', () => {
  it('renders empty state when no items', async () => {
    server.use(http.get('/api/v1/candidates', () =>
      HttpResponse.json({ items: [], total: 0, page: 1, pageSize: 10, totalPages: 0 })));
    wrap();
    expect(await screen.findByText(/no hay candidatos|no candidates/i)).toBeInTheDocument();
  });

  it('renders rows and supports delete via confirm', async () => {
    server.use(
      http.get('/api/v1/candidates', () =>
        HttpResponse.json({ items: [{ id: '1', firstName: 'A', lastName: 'B', email: 'x@y.com', phone: null, createdAt: '2024-01-15T00:00:00Z', cv: null }], total: 1, page: 1, pageSize: 10, totalPages: 1 })),
      http.delete('/api/v1/candidates/1', () => new HttpResponse(null, { status: 204 })),
    );
    wrap();
    expect(await screen.findByText('A')).toBeInTheDocument();
    // Click the delete button in the table row
    await userEvent.click(screen.getByRole('button', { name: /^borrar$|^delete$/i }));
    // Confirm dialog appears; click confirm button scoped within the dialog
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: /^borrar$|^delete$/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/eliminado|deleted/i);
  });
});
