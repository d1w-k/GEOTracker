// 📄 i18n/storage.ts — Language preference storage operations for persistence.

/**
 * Language Preference Storage Operations
 * Handles persistence of user language preferences using AsyncStorage.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Language } from './types';
import { defaultLanguage } from './translations';
import { isValidLanguage } from './utils';

const LANGUAGE_STORAGE_KEY = 'selectedLanguage';

/**
 * Loads saved language preference from storage
 * Returns default language if no preference is saved or if loading fails.
 */
export const loadSavedLanguage = async (): Promise<Language> => {
  try {
    const savedLanguage = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
    
    if (savedLanguage && isValidLanguage(savedLanguage)) {
      return savedLanguage;
    }
    
    return defaultLanguage;
  } catch (error) {
    console.error('Language loading error:', error);
    return defaultLanguage;
  }
};

/**
 * Saves language preference to storage
 * Persists user's language choice for future app sessions.
 */
export const saveLanguage = async (language: Language): Promise<void> => {
  try {
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch (error) {
    console.error('Language saving error:', error);
    throw error;
  }
};
