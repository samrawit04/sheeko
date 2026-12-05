'use client';

// Language support: Amharic (default) · English · Afaan Oromoo · Tigrinya.
// - Amharic is the source text: every t("…") key IS the Amharic sentence, so the app
//   reads naturally in code and falls back to Amharic if a translation is missing.
// - The chosen language lives in memory only (never localStorage/cookies): it resets
//   on reload, like everything else in the app, so the phone keeps no trace.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { translate, type Lang } from './translations';

export type { Lang } from './translations';

export const LANGUAGES: { code: Lang; label: string }[] = [
  { code: 'am', label: 'አማርኛ' },
  { code: 'en', label: 'English' },
  { code: 'om', label: 'Afaan Oromoo' },
  { code: 'ti', label: 'ትግርኛ' },
];

export const DEFAULT_LANG: Lang = 'am';

export type TFn = (text: string, vars?: Record<string, string | number>) => string;

const LanguageContext = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: TFn } | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(DEFAULT_LANG);
  const t = useCallback<TFn>((text, vars) => translate(text, lang, vars), [lang]);

  // Keep <html lang> correct for screen readers and fonts.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, t }), [lang, t]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside <LanguageProvider>');
  return ctx;
}

/** Shortcut: const t = useT(); t("አስቸኳይ እርዳታ") */
export function useT(): TFn {
  return useLanguage().t;
}

/** Language picker: each language is shown in its own script. Order: Amharic first. */
export function LanguageSwitch({ compact }: { compact?: boolean }) {
  const { lang, setLang } = useLanguage();
  return (
    <select
      className={`language-select${compact ? ' compact' : ''}`}
      aria-label="ቋንቋ / Language / Afaan / ቋንቋ"
      value={lang}
      onChange={(e) => setLang(e.target.value as Lang)}
      translate="no"
    >
      {LANGUAGES.map((l) => (
        <option key={l.code} value={l.code} lang={l.code}>{l.label}</option>
      ))}
    </select>
  );
}
