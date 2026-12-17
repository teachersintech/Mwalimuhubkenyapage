import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { Locale } from '../types/database.ts';
import { TRANSLATIONS, type TranslationDictionary } from './translations.ts';

const STORAGE_KEY = 'mhk_preferred_locale';

interface LanguageContextValue {
  locale: Locale;
  t: TranslationDictionary;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  localizedPath: (subPath: string) => string;
  pickText: (en: string, sw?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readPersistedLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'sw') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();

  const pathLocale: Locale | null = location.pathname.startsWith('/sw')
    ? 'sw'
    : location.pathname.startsWith('/en')
      ? 'en'
      : null;

  const [locale, setLocaleState] = useState<Locale>(() => pathLocale ?? readPersistedLocale());

  useEffect(() => {
    if (pathLocale && pathLocale !== locale) {
      setLocaleState(pathLocale);
    }
  }, [pathLocale, locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      window.localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // ignore storage errors
    }
  }, [locale]);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }

    const stripped = location.pathname.replace(/^\/(en|sw)(?=\/|$)/, '') || '';
    const targetPath = `/${next}${stripped === '/' ? '' : stripped}${location.search}${location.hash}`;
    navigate(targetPath, { replace: false });
  };

  const toggleLocale = () => {
    setLocale(locale === 'en' ? 'sw' : 'en');
  };

  const localizedPath = (subPath: string) => {
    if (subPath === '/admin' || subPath.startsWith('/admin/')) return subPath;
    const clean = subPath.startsWith('/') ? subPath : `/${subPath}`;
    return clean === '/' ? `/${locale}` : `/${locale}${clean}`;
  };

  const pickText = (en: string, sw?: string) => {
    if (locale === 'sw' && sw && sw.trim().length > 0) {
      return sw;
    }
    return en;
  };

  const value = useMemo<LanguageContextValue>(
    () => ({
      locale,
      t: TRANSLATIONS[locale],
      setLocale,
      toggleLocale,
      localizedPath,
      pickText,
    }),
    [locale, location.pathname, location.search, location.hash],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return ctx;
}
