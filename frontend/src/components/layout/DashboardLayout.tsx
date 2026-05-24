import { Link, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';

export function DashboardLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const navLink = (to: string, label: string) => (
    <Link to={to} className={clsx(
      'px-3 py-1 rounded',
      pathname === to ? 'bg-blue-600 text-white' : 'hover:bg-gray-100',
    )}>{label}</Link>
  );
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-xl font-bold">LTI ATS</h1>
          <nav className="flex items-center gap-3">
            {navLink('/dashboard', t('common.dashboard'))}
            {navLink('/candidates', t('candidates.title'))}
            {navLink('/candidates/new', t('candidates.addTitle'))}
            <LanguageSwitcher />
          </nav>
        </div>
      </header>
      <main className="flex-1 max-w-5xl w-full mx-auto p-4">
        <Outlet />
      </main>
    </div>
  );
}
