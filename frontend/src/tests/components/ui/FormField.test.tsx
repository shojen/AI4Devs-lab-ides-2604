import { render, screen } from '@testing-library/react';
import { FormField } from '../../../components/ui/FormField';
import { Input } from '../../../components/ui/Input';

describe('FormField', () => {
  it('links label to input via htmlFor/id', () => {
    render(<FormField label="Email"><Input /></FormField>);
    const input = screen.getByLabelText('Email');
    const id = input.getAttribute('id');
    expect(document.querySelector(`label[for="${id}"]`)).toBeTruthy();
  });
  it('shows error and sets aria-invalid', () => {
    render(<FormField label="Email" error="bad"><Input /></FormField>);
    expect(screen.getByText('bad')).toHaveAttribute('role', 'alert');
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
  });
  it('marks required with visible asterisk', () => {
    render(<FormField label="Email" required><Input /></FormField>);
    expect(screen.getByText('*')).toBeInTheDocument();
  });
});
