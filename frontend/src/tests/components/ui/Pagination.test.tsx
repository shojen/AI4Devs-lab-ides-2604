import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Pagination } from '../../../components/ui/Pagination';
import '../../../i18n';

describe('Pagination', () => {
  it('renders nothing when totalPages <= 1', () => {
    render(<Pagination page={1} totalPages={1} onPageChange={() => {}} />);
    // No navigation landmark means nothing was rendered
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('marks current page with aria-current', () => {
    render(<Pagination page={2} totalPages={3} onPageChange={() => {}} />);
    // Page 2 button should have aria-current="page" — query it via role+name
    expect(screen.getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page');
  });

  it('truncates with ellipses when many pages', () => {
    render(<Pagination page={5} totalPages={10} onPageChange={() => {}} />);
    expect(screen.getAllByText('…').length).toBeGreaterThan(0);
  });

  it('calls onPageChange on click', async () => {
    const onPageChange = jest.fn();
    render(<Pagination page={1} totalPages={3} onPageChange={onPageChange} />);
    await userEvent.click(screen.getByText('2'));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('previous button disabled on page 1', () => {
    render(<Pagination page={1} totalPages={3} onPageChange={() => {}} />);
    expect(screen.getByLabelText(/previous|anterior/i)).toBeDisabled();
  });

  it('next button disabled on last page', () => {
    render(<Pagination page={3} totalPages={3} onPageChange={() => {}} />);
    expect(screen.getByLabelText(/next|siguiente/i)).toBeDisabled();
  });

  it('previous button calls onPageChange with page-1', async () => {
    const onPageChange = jest.fn();
    render(<Pagination page={2} totalPages={3} onPageChange={onPageChange} />);
    await userEvent.click(screen.getByLabelText(/previous|anterior/i));
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it('next button calls onPageChange with page+1', async () => {
    const onPageChange = jest.fn();
    render(<Pagination page={2} totalPages={3} onPageChange={onPageChange} />);
    await userEvent.click(screen.getByLabelText(/next|siguiente/i));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('renders all pages when totalPages <= 7 without ellipsis', () => {
    render(<Pagination page={4} totalPages={7} onPageChange={() => {}} />);
    // All pages 1-7 rendered, no ellipsis
    expect(screen.queryByText('…')).not.toBeInTheDocument();
    [1, 2, 3, 4, 5, 6, 7].forEach(n => expect(screen.getByText(String(n))).toBeInTheDocument());
  });

  it('shows no leading ellipsis when near the start (page=2, many pages)', () => {
    render(<Pagination page={2} totalPages={10} onPageChange={() => {}} />);
    // start = max(2, 1) = 2, so start is NOT > 2, no leading ellipsis; trailing ellipsis should appear
    const ellipses = screen.getAllByText('…');
    expect(ellipses).toHaveLength(1);
  });

  it('shows no trailing ellipsis when near the end (page=9, many pages)', () => {
    render(<Pagination page={9} totalPages={10} onPageChange={() => {}} />);
    // end = min(9, 8) = 8... wait, end = min(10-1, 9+1) = min(9, 10) = 9, total-1 = 9, so NOT < total-1
    const ellipses = screen.getAllByText('…');
    expect(ellipses).toHaveLength(1);
  });
});
