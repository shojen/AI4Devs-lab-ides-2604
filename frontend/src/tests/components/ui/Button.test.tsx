import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '../../../components/ui/Button';

describe('Button', () => {
  it('renders children and triggers onClick', async () => {
    const onClick = jest.fn();
    render(<Button onClick={onClick}>Save</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClick).toHaveBeenCalled();
  });
  it('disables when loading=true', () => {
    render(<Button loading>X</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });
  it('applies danger variant', () => {
    render(<Button variant="danger">X</Button>);
    expect(screen.getByRole('button').className).toMatch(/bg-red/);
  });

  it('applies secondary variant', () => {
    render(<Button variant="secondary">X</Button>);
    expect(screen.getByRole('button').className).toMatch(/bg-gray-100/);
  });
});
