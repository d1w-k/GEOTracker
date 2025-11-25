// 📄 i18n/translations.ts — Translation data and language configuration for internationalization.

import enTranslations from './locales/en.json';
import trTranslations from './locales/tr.json';
import { Language, TranslationData } from './types';

export const translations: Record<Language, TranslationData> = {
  en: enTranslations,
  tr: trTranslations,
};

export const defaultLanguage: Language = 'en';

export const supportedLanguages: Language[] = ['en', 'tr'];
