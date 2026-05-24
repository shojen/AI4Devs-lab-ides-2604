import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Textarea } from '../../../components/ui/Textarea';

describe('Textarea', () => {
  it('lets user type', async () => {
    render(<Textarea aria-label="t" />);
    await userEvent.type(screen.getByLabelText('t'), 'hi');
    expect(screen.getByLabelText('t')).toHaveValue('hi');
  });
  it('applies error border', () => {
    render(<Textarea aria-label="t" error />);
    expect(screen.getByLabelText('t').className).toMatch(/border-red/);
  });
});
