// 📄 i18n/index.ts — Main internationalization module exporting all i18n functionality and utilities.

// Context-based usage (in React components)
export { I18nProvider, useI18n } from './context';

// Standalone usage (without Context)
export { 
  changeLanguage, 
  getCurrentLanguage, 
  t, 
  loadSavedLanguageStandalone as loadSavedLanguage 
} from './standalone';

// Types
export type { Language, I18nContextType, I18nProviderProps } from './types';

// Helper functions
export { translate, isValidLanguage } from './utils';

// Translation data
export { translations, defaultLanguage, supportedLanguages } from './translations';
