import { useState, useCallback } from 'react';
import uz from '../i18n/uz';
import ru from '../i18n/ru';
import { LanguageContext } from './LanguageContextDefinition';

const TRANSLATIONS = { uz, ru };
const STORAGE_KEY = 'tezzprava_lang';
const LEGACY_KEY = 'roadready_lang'; // before the rename to tezzPrava

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    return localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY) || 'uz'; // UZB default
  });

  const setLang = useCallback((newLang) => {
    localStorage.setItem(STORAGE_KEY, newLang);
    setLangState(newLang);
  }, []);

  // t('dashboard.xp') → translated string
  const t = useCallback(
    (key) => {
      const keys = key.split('.');
      let val = TRANSLATIONS[lang];
      for (const k of keys) {
        val = val?.[k];
      }
      return val ?? key; // fallback to key if translation missing
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}
