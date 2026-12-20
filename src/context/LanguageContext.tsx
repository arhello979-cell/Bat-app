import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  getTranslationBundle,
  LANG_STORAGE_KEY,
  resolveSupportedLang,
  type SupportedLang,
  type TranslationBundle,
} from '../i18n/translations';

interface LanguageContextValue {
  lang: SupportedLang;
  setLang: (next: SupportedLang) => void;
  copy: TranslationBundle;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readInitialLang(): SupportedLang {
  if (typeof window === 'undefined') return 'en';
  try {
    return resolveSupportedLang(window.localStorage.getItem(LANG_STORAGE_KEY));
  } catch {
    return 'en';
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<SupportedLang>(readInitialLang);

  const setLang = useCallback((next: SupportedLang) => {
    const resolved = resolveSupportedLang(next);
    setLangState(resolved);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, resolved);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, []);

  const copy = useMemo(() => getTranslationBundle(lang), [lang]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.title = copy.pageTitle;
    }
  }, [lang, copy.pageTitle]);

  const value = useMemo<LanguageContextValue>(
    () => ({ lang, setLang, copy }),
    [lang, setLang, copy]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: 'en',
      setLang: () => undefined,
      copy: getTranslationBundle('en'),
    };
  }
  return ctx;
}
