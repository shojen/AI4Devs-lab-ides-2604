import { render } from '@testing-library/react';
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
});
