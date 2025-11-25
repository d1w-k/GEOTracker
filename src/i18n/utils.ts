// 📄 i18n/utils.ts — Utility functions for internationalization and translation management.

/**
 * i18n Helper Functions
 * Provides utility functions for translation management and language handling.
 */

import { Language, TranslationData } from './types';
import { translations, defaultLanguage } from './translations';

/**
 * Resolves nested keys (e.g., 'settings.title' -> translations.settings.title)
 * Handles dot notation for accessing nested translation objects.
 */
export const getNestedValue = (obj: TranslationData, key: string): string => {
  const keys = key.split('.');
  let value: any = obj;
  
  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k];
    } else {
      console.warn(`Translation key not found: ${key}`);
      return key; // Return key if not found
    }
  }
  
  return typeof value === 'string' ? value : key;
};

/**
 * Returns translation text for the specified language
 * Uses nested key resolution to access translation values.
 */
export const translate = (language: Language, key: string): string => {
  const translationData = translations[language];
  return getNestedValue(translationData, key);
};

/**
 * Checks if the language code is valid
 */
export const isValidLanguage = (lang: string): lang is Language => {
  return ['en', 'tr'].includes(lang);
};

/**
 * Returns the default language
 */
export const getDefaultLanguage = (): Language => defaultLanguage;
