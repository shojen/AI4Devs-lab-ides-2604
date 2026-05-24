import { useTranslation } from 'react-i18next';

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const langs: ('es' | 'en')[] = ['es', 'en'];
  return (
    <div role="group" aria-label={t('common.language')} className="flex gap-1">
      {langs.map(l => (
        <button
          key={l}
          onClick={() => i18n.changeLanguage(l)}
          aria-pressed={i18n.language === l}
          className={i18n.language === l ? 'font-bold underline' : 'opacity-70'}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
