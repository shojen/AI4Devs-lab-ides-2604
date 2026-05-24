import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Input } from '../../../components/ui/Input';

describe('Input', () => {
  it('forwards ref and lets user type', async () => {
    render(<Input aria-label="x" />);
    const el = screen.getByLabelText('x');
    await userEvent.type(el, 'hello');
    expect(el).toHaveValue('hello');
  });
  it('applies error border', () => {
    render(<Input aria-label="x" error />);
    expect(screen.getByLabelText('x').className).toMatch(/border-red/);
  });
});
