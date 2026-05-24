import { render, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FileInput } from '../../../components/ui/FileInput';

describe('FileInput', () => {
  it('invokes onFileSelected with selected file', async () => {
    const onFileSelected = jest.fn();
    const { container } = render(<FileInput id="cv" accept=".pdf" onFileSelected={onFileSelected} />);
    const input = container.querySelector('#cv') as HTMLInputElement;
    const file = new File(['x'], 'cv.pdf', { type: 'application/pdf' });
    await userEvent.upload(input, file);
    expect(onFileSelected).toHaveBeenCalledWith(file);
  });

  it('invokes onFileSelected with null when no file selected', () => {
    const onFileSelected = jest.fn();
    const { container } = render(<FileInput id="cv2" accept=".pdf" onFileSelected={onFileSelected} />);
    const input = container.querySelector('#cv2') as HTMLInputElement;
    // Fire change event with empty files list
    fireEvent.change(input, { target: { files: [] } });
    expect(onFileSelected).toHaveBeenCalledWith(null);
  });

  it('applies error styling when error prop is true', () => {
    const { container } = render(<FileInput id="cv3" accept=".pdf" onFileSelected={() => {}} error={true} />);
    const input = container.querySelector('#cv3') as HTMLInputElement;
    expect(input.className).toMatch(/text-red/);
  });
});
