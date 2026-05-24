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
});
