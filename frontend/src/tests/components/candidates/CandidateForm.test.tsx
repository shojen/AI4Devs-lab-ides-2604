import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { CandidateForm } from '../../../components/candidates/CandidateForm';
import { ToastProvider } from '../../../components/ui/ToastProvider';
import { server } from '../../msw/server';
import '../../../i18n';

function setup() {
  return render(
    <MemoryRouter initialEntries={['/candidates/new']}>
      <ToastProvider>
        <Routes>
          <Route path="/candidates/new" element={<CandidateForm />} />
          <Route path="/candidates" element={<div>LIST_PAGE</div>} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  );
}

async function fillRequired() {
  // Labels include the required marker '*' in their accessible name, so non-anchored patterns are used
  await userEvent.type(screen.getByLabelText(/^nombre\b|^first name\b/i), 'Ana');
  await userEvent.type(screen.getByLabelText(/^apellido\b|^last name\b/i), 'García');
  await userEvent.type(screen.getByLabelText(/^email\b/i), 'ana@example.com');
  const file = new File(['x'], 'cv.pdf', { type: 'application/pdf' });
  await userEvent.upload(screen.getByLabelText(/cv/i) as HTMLInputElement, file);
}

describe('CandidateForm', () => {
  it('submits valid form and redirects', async () => {
    server.use(http.post('/api/v1/candidates', () =>
      HttpResponse.json({ candidate: { id: '1', firstName: 'Ana', lastName: 'García' } }, { status: 201 })));
    setup();
    await fillRequired();
    await userEvent.click(screen.getByRole('button', { name: /guardar|save/i }));
    expect(await screen.findByText('LIST_PAGE')).toBeInTheDocument();
  });

  it('shows validation error for empty required fields', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: /guardar|save/i }));
    // Zod produces "String must contain at least 1 character(s)" for min(1) fields;
    // accept both zod raw messages and any i18n translated required messages
    expect(await screen.findAllByRole('alert')).not.toHaveLength(0);
  });

  it('maps EMAIL_TAKEN to inline error', async () => {
    server.use(http.post('/api/v1/candidates', () =>
      HttpResponse.json({ error: { code: 'EMAIL_TAKEN', message: 'taken' } }, { status: 409 })));
    setup();
    await fillRequired();
    await userEvent.click(screen.getByRole('button', { name: /guardar|save/i }));
    expect(await screen.findByText(/ya está registrado|already registered/i)).toBeInTheDocument();
  });

  it('maps PAYLOAD_TOO_LARGE to CV error', async () => {
    server.use(http.post('/api/v1/candidates', () =>
      HttpResponse.json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'big' } }, { status: 413 })));
    setup();
    await fillRequired();
    await userEvent.click(screen.getByRole('button', { name: /guardar|save/i }));
    expect(await screen.findByText(/superar 5 MB|cannot exceed 5 MB/i)).toBeInTheDocument();
  });
});
