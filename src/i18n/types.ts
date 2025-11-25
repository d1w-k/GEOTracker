// 📄 i18n/types.ts — Type definitions for internationalization system.

/**
 * i18n Type Definitions
 * Defines interfaces and types for the internationalization system.
 */

export type Language = 'en' | 'tr';

export interface I18nContextType {
  language: Language;
  t: (key: string) => string;
  changeLanguage: (lang: Language) => Promise<void>;
  getCurrentLanguage: () => Language;
}

export interface I18nProviderProps {
  children: React.ReactNode;
}

export interface TranslationData {
  [key: string]: string | TranslationData;
}
