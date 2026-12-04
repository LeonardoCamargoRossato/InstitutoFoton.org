import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_LOCALE, type Locale } from './languageTypes';
import { ENABLED_LANGUAGES } from './languageRegistry';
import { enUS, esES, ptBR, zhCN, type TranslationCatalog } from './catalog';

type LanguageContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: TranslationCatalog;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);
  const selectedLocale = useRef<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const syncRouteChange = () => {
      if (window.location.hash) return;
      setLocaleState(selectedLocale.current);
    };
    window.addEventListener('popstate', syncRouteChange);
    return () => window.removeEventListener('popstate', syncRouteChange);
  }, []);

  const setLocale = (nextLocale: Locale) => {
    if (!ENABLED_LANGUAGES.some((language) => language.locale === nextLocale)) return;
    selectedLocale.current = nextLocale;
    setLocaleState(nextLocale);
  };

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const t =
    locale === 'zh-CN' ? zhCN : locale === 'es-ES' ? esES : locale === 'en-US' ? enUS : ptBR;
  const value = useMemo(() => ({ locale, setLocale, t }), [locale, t]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within LanguageProvider');
  return context;
}
