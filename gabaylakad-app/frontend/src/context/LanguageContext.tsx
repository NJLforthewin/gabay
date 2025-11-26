import React, { createContext, useState, useEffect, ReactNode, useMemo } from 'react';
import en from '../locales/en.json';
import fil from '../locales/fil.json';

// Translation types
export type Language = 'en' | 'fil';

export interface Translations {
  [key: string]: string | Translations;
}

const translationMap: Record<Language, Translations> = {
  en,
  fil,
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, defaultValue?: string) => string;
  translations: Translations;
}

export const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  setLanguage: () => {},
  t: (key: string, defaultValue?: string) => defaultValue || key,
  translations: {},
});

interface LanguageProviderProps {
  children: ReactNode;
}

export const LanguageProvider = ({ children }: LanguageProviderProps) => {
  // Initialize from localStorage, default to 'en'
  const [language, setLanguageState] = useState<Language>(() => {
    const savedLang = localStorage.getItem('app-language') as Language;
    return (savedLang && ['en', 'fil'].includes(savedLang) ? savedLang : 'en');
  });

  // Save language to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('app-language', language);
  }, [language]);

  // Helper function to get nested translation values
  const getTranslation = (key: string, defaultValue?: string): string => {
    const keys = key.split('.');
    let value: any = translationMap[language];

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        return defaultValue || key;
      }
    }

    return typeof value === 'string' ? value : (defaultValue || key);
  };

  const translations = useMemo(() => translationMap[language], [language]);

  const value: LanguageContextType = {
    language,
    setLanguage: setLanguageState,
    t: getTranslation,
    translations,
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

// Custom hook to use language context
export const useLanguage = () => {
  const context = React.useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
};
