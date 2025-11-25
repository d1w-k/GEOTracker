// 📄 i18n/standalone.ts — Standalone i18n functions for use without React context.

/**
 * Standalone i18n functions for use without React context.
 * Provides language management and translation functions outside of React components.
 */

import { Language } from './types';
import { translate } from './utils';
import { loadSavedLanguage, saveLanguage } from './storage';

// Global language state
let currentLanguage: Language = 'en';

/**
 * Change language (standalone)
 */
export const changeLanguage = async (newLanguage: Language): Promise<void> => {
  try {
    await saveLanguage(newLanguage);
    currentLanguage = newLanguage;
  } catch (error) {
    console.error('Language change error:', error);
    throw error;
  }
};

/**
 * Get current language (standalone)
 */
export const getCurrentLanguage = (): Language => currentLanguage;

/**
 * Translate text (standalone)
 */
export const t = (key: string): string => translate(currentLanguage, key);

/**
 * Load saved language (standalone)
 */
export const loadSavedLanguageStandalone = async (): Promise<void> => {
  try {
    const savedLanguage = await loadSavedLanguage();
    currentLanguage = savedLanguage;
  } catch (error) {
    console.error('Language loading error:', error);
  }
};
