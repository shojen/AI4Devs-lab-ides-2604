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

  it('renders hint text and links it via aria-describedby', () => {
    render(<FormField label="Email" hint="Enter your email"><Input /></FormField>);
    expect(screen.getByText('Enter your email')).toBeInTheDocument();
    const input = screen.getByLabelText('Email');
    const hintEl = screen.getByText('Enter your email');
    expect(input.getAttribute('aria-describedby')).toBe(hintEl.getAttribute('id'));
  });

  it('links both hint and error when both provided', () => {
    render(<FormField label="Email" hint="Hint text" error="Error text"><Input /></FormField>);
    const input = screen.getByLabelText('Email');
    const describedBy = input.getAttribute('aria-describedby') ?? '';
    expect(describedBy.split(' ')).toHaveLength(2);
  });
});
