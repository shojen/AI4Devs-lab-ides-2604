import { render, screen } from '@testing-library/react';
import App from '../App';
import { http, HttpResponse } from 'msw';
import { server } from './msw/server';
import '../i18n';

it('redirects index to /dashboard', async () => {
  server.use(http.get('/api/v1/candidates', () =>
    HttpResponse.json({ items: [], total: 0, page: 1, pageSize: 10, totalPages: 0 })));
  window.history.replaceState({}, '', '/');
  render(<App />);
  const links = await screen.findAllByRole('link', { name: /añadir candidato|add candidate/i });
  expect(links.length).toBeGreaterThan(0);
});
