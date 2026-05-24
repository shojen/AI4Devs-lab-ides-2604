import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LanguageSwitcher } from '../../../components/ui/LanguageSwitcher';
import i18n from '../../../i18n';

describe('LanguageSwitcher', () => {
  beforeEach(async () => { await i18n.changeLanguage('es'); });

  it('marks current language with aria-pressed', () => {
    render(<LanguageSwitcher />);
    expect(screen.getByText('ES')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('EN')).toHaveAttribute('aria-pressed', 'false');
  });

  it('switches language on click', async () => {
    render(<LanguageSwitcher />);
    await userEvent.click(screen.getByText('EN'));
    expect(i18n.language).toBe('en');
  });
});
