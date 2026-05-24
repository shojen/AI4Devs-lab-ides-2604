import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FileInput } from '../../../components/ui/FileInput';

/** Wraps FileInput with a visible label so tests can locate it via accessible queries */
function renderWithLabel(props: React.ComponentProps<typeof FileInput> & { labelText?: string }) {
  const { labelText = 'Upload CV', ...rest } = props;
  return render(
    <label>
      {labelText}
      <FileInput {...rest} />
    </label>,
  );
}

describe('FileInput', () => {
  it('invokes onFileSelected with selected file', async () => {
    const onFileSelected = jest.fn();
    renderWithLabel({ accept: '.pdf', onFileSelected, labelText: 'CV1' });
    const input = screen.getByLabelText('CV1') as HTMLInputElement;
    const file = new File(['x'], 'cv.pdf', { type: 'application/pdf' });
    await userEvent.upload(input, file);
    expect(onFileSelected).toHaveBeenCalledWith(file);
  });

  it('invokes onFileSelected with null when no file selected', () => {
    const onFileSelected = jest.fn();
    renderWithLabel({ accept: '.pdf', onFileSelected, labelText: 'CV2' });
    const input = screen.getByLabelText('CV2') as HTMLInputElement;
    // Fire change event with empty files list
    fireEvent.change(input, { target: { files: [] } });
    expect(onFileSelected).toHaveBeenCalledWith(null);
  });

  it('applies error styling when error prop is true', () => {
    renderWithLabel({ accept: '.pdf', onFileSelected: () => {}, error: true, labelText: 'CV3' });
    const input = screen.getByLabelText('CV3') as HTMLInputElement;
    expect(input.className).toMatch(/text-red/);
  });
});
