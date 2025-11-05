// 📄 i18n/context.tsx — React context provider for internationalization with language switching and translation functionality.

import React, { createContext, useContext, useState, useEffect } from 'react';
import { I18nContextType, I18nProviderProps, Language } from './types';
import { translate } from './utils';
import { loadSavedLanguage, saveLanguage } from './storage';

const I18nContext = createContext<I18nContextType | undefined>(undefined);

/**
 * Hook for accessing internationalization context within React components.
 * Provides language switching and translation functionality.
 */
export const useI18n = (): I18nContextType => {
  const context = useContext(I18nContext);
  
  if (!context) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  
  return context;
};

/**
 * React context provider for internationalization functionality.
 * Manages language state and provides translation capabilities to child components.
 */
export const I18nProvider: React.FC<I18nProviderProps> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('en');

  // Change language
  const changeLanguage = async (newLanguage: Language): Promise<void> => {
    try {
      await saveLanguage(newLanguage);
      setLanguage(newLanguage);
    } catch (error) {
      console.error('Language change error:', error);
      throw error;
    }
  };

  // Get current language
  const getCurrentLanguage = (): Language => language;

  // Translate text
  const t = (key: string): string => translate(language, key);

  // Load saved language
  useEffect(() => {
    const initializeLanguage = async () => {
      try {
        const savedLanguage = await loadSavedLanguage();
        setLanguage(savedLanguage);
      } catch (error) {
        console.error('Language initialization error:', error);
      }
    };

    initializeLanguage();
  }, []);

  const value: I18nContextType = {
    language,
    t,
    changeLanguage,
    getCurrentLanguage,
  };

  return React.createElement(
    I18nContext.Provider,
    { value },
    children
  );
};
