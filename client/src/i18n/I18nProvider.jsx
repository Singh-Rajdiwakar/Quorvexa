import { createContext, useContext, useMemo } from 'react';
import { useChatStore } from '../store/chatStore';
import { translations } from './translations';

const I18nContext = createContext({
  language: 'en',
  t: (key) => key
});

export function I18nProvider({ children }) {
  const language = useChatStore((state) => state.language);

  const value = useMemo(() => {
    const table = translations[language] || translations.en;
    return {
      language,
      t: (key) => table[key] || translations.en[key] || key
    };
  }, [language]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
