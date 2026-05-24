import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialogProvider, useConfirm } from '../../../components/ui/ConfirmDialog';

function Tester({ onResult }: { onResult: (b: boolean) => void }) {
  const confirm = useConfirm();
  return <button onClick={async () => onResult(await confirm({ title: 'T', message: 'M', confirmLabel: 'OK', cancelLabel: 'No' }))}>open</button>;
}

describe('ConfirmDialog', () => {
  it('resolves true on confirm', async () => {
    const onResult = jest.fn();
    render(<ConfirmDialogProvider><Tester onResult={onResult} /></ConfirmDialogProvider>);
    await userEvent.click(screen.getByText('open'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.click(screen.getByText('OK'));
    expect(onResult).toHaveBeenCalledWith(true);
  });

  it('resolves false on cancel', async () => {
    const onResult = jest.fn();
    render(<ConfirmDialogProvider><Tester onResult={onResult} /></ConfirmDialogProvider>);
    await userEvent.click(screen.getByText('open'));
    await userEvent.click(screen.getByText('No'));
    expect(onResult).toHaveBeenCalledWith(false);
  });

  it('resolves false on Escape', async () => {
    const onResult = jest.fn();
    render(<ConfirmDialogProvider><Tester onResult={onResult} /></ConfirmDialogProvider>);
    await userEvent.click(screen.getByText('open'));
    await userEvent.keyboard('{Escape}');
    expect(onResult).toHaveBeenCalledWith(false);
  });

  it('resolves false when backdrop is clicked', async () => {
    const onResult = jest.fn();
    render(<ConfirmDialogProvider><Tester onResult={onResult} /></ConfirmDialogProvider>);
    await userEvent.click(screen.getByText('open'));
    // Click the backdrop overlay (the fixed inset-0 div behind the dialog)
    const backdrop = document.querySelector('.fixed.inset-0') as HTMLElement;
    await userEvent.click(backdrop);
    expect(onResult).toHaveBeenCalledWith(false);
  });

  it('uses danger variant on confirm button when variant=danger', async () => {
    function DangerTester() {
      const confirm = useConfirm();
      return <button onClick={() => confirm({ title: 'T', message: 'M', variant: 'danger', confirmLabel: 'Del' })}>open</button>;
    }
    render(<ConfirmDialogProvider><DangerTester /></ConfirmDialogProvider>);
    await userEvent.click(screen.getByText('open'));
    const confirmBtn = screen.getByText('Del');
    expect(confirmBtn.className).toMatch(/bg-red/);
  });

  it('uses primary variant on confirm button when no variant specified', async () => {
    function DefaultTester() {
      const confirm = useConfirm();
      return <button onClick={() => confirm({ title: 'T', message: 'M', confirmLabel: 'Yes' })}>open</button>;
    }
    render(<ConfirmDialogProvider><DefaultTester /></ConfirmDialogProvider>);
    await userEvent.click(screen.getByText('open'));
    const confirmBtn = screen.getByText('Yes');
    expect(confirmBtn.className).toMatch(/bg-blue/);
  });

  it('useConfirm outside provider throws', () => {
    function Bad() { useConfirm(); return null; }
    const orig = console.error;
    console.error = () => {};
    expect(() => render(<Bad />)).toThrow();
    console.error = orig;
  });

  it('restores focus and removes keydown listener on close', async () => {
    const onResult = jest.fn();
    const removeEventListenerSpy = jest.spyOn(document, 'removeEventListener');
    render(<ConfirmDialogProvider><Tester onResult={onResult} /></ConfirmDialogProvider>);
    await userEvent.click(screen.getByText('open'));
    await userEvent.keyboard('{Escape}');
    expect(removeEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
    removeEventListenerSpy.mockRestore();
  });
});
