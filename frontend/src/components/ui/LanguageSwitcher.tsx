import { useTranslation } from 'react-i18next';

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const langs: ('es' | 'en')[] = ['es', 'en'];
  return (
    <div role="group" aria-label={t('common.language')} className="rounded-lg border border-slate-200 p-0.5 inline-flex">
      {langs.map(l => (
        <button
          key={l}
          onClick={() => i18n.changeLanguage(l)}
          aria-pressed={i18n.language === l}
          className={
            i18n.language === l
              ? 'px-2 py-1 rounded-md text-xs font-medium bg-indigo-600 text-white'
              : 'px-2 py-1 rounded-md text-xs font-medium text-slate-500 hover:text-slate-700'
          }
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
