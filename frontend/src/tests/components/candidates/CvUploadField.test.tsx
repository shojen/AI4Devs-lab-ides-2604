import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { CvUploadField } from '../../../components/candidates/CvUploadField';
import '../../../i18n';

function Host() {
  const [v, setV] = useState<File | null>(null);
  return <CvUploadField value={v} onChange={setV} />;
}

describe('CvUploadField', () => {
  it('accepts valid PDF', async () => {
    render(<Host />);
    const file = new File(['x'], 'cv.pdf', { type: 'application/pdf' });
    const input = screen.getByLabelText(/cv/i) as HTMLInputElement;
    await userEvent.upload(input, file);
    expect(screen.getByText(/cv\.pdf/)).toBeInTheDocument();
  });

  it('rejects EXE by extension', async () => {
    render(<Host />);
    const file = new File(['x'], 'evil.exe', { type: 'application/octet-stream' });
    await userEvent.upload(screen.getByLabelText(/cv/i) as HTMLInputElement, file);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('rejects file > 5MB', async () => {
    render(<Host />);
    const big = new File([new Uint8Array(6 * 1024 * 1024)], 'big.pdf', { type: 'application/pdf' });
    await userEvent.upload(screen.getByLabelText(/cv/i) as HTMLInputElement, big);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});
