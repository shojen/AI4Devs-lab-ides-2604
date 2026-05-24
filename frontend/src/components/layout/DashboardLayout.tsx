import { Link, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';

export function DashboardLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const navLink = (to: string, label: string) => (
    <Link
      to={to}
      className={clsx(
        'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
        pathname === to
          ? 'bg-indigo-50 text-indigo-700'
          : 'text-slate-600 hover:bg-slate-100',
      )}
    >{label}</Link>
  );
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 text-white grid place-items-center font-bold text-sm select-none">
              L
            </div>
            <h1 className="text-lg font-semibold text-slate-900">LTI ATS</h1>
          </div>
          <nav className="flex items-center gap-2">
            {navLink('/dashboard', t('common.dashboard'))}
            {navLink('/candidates', t('candidates.title'))}
            {navLink('/candidates/new', t('candidates.addTitle'))}
            <div className="ml-2">
              <LanguageSwitcher />
            </div>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <div className="max-w-5xl mx-auto px-4 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
