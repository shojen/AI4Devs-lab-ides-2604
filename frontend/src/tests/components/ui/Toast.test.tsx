import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ToastProvider, useToast } from '../../../components/ui/ToastProvider';

function Tester() {
  const t = useToast();
  return (
    <div>
      <button onClick={() => t.success('done')}>ok</button>
      <button onClick={() => t.error('boom')}>err</button>
    </div>
  );
}

describe('Toast', () => {
  it('shows success toast with role=status', async () => {
    render(<ToastProvider><Tester /></ToastProvider>);
    await userEvent.click(screen.getByText('ok'));
    expect(screen.getByRole('status')).toHaveTextContent('done');
  });

  it('shows error toast with role=alert', async () => {
    render(<ToastProvider><Tester /></ToastProvider>);
    await userEvent.click(screen.getByText('err'));
    expect(screen.getByRole('alert')).toHaveTextContent('boom');
  });

  it('useToast outside provider throws', () => {
    const orig = console.error;
    console.error = () => {};
    expect(() => render(<Tester />)).toThrow();
    console.error = orig;
  });
});
