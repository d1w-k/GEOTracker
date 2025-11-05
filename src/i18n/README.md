# i18n System

This module provides language support for React Native applications without using external libraries.

## Structure

```
src/i18n/
├── README.md           # This file
├── index.ts           # Main module - all exports
├── types.ts           # TypeScript type definitions
├── translations.ts    # Translation data management
├── utils.ts           # Helper functions
├── storage.ts         # AsyncStorage operations
├── context.tsx        # React Context and Provider
├── standalone.ts      # Usage without Context
└── locales/           # Translation files
    ├── en.json        # English translations
    └── tr.json        # Turkish translations
```

## Usage

### 1. Context-Based Usage (Recommended)

```tsx
import { I18nProvider, useI18n } from '../i18n';

// App.tsx
function App() {
  return (
    <I18nProvider>
      <YourComponents />
    </I18nProvider>
  );
}

// Inside component
function MyComponent() {
  const { t, changeLanguage, language } = useI18n();
  
  return (
    <View>
      <Text>{t('home.title')}</Text>
      <Button onPress={() => changeLanguage('tr')} title="Türkçe" />
    </View>
  );
}
```

### 2. Standalone Usage

```tsx
import { t, changeLanguage, loadSavedLanguage } from '../i18n';

// At app startup
await loadSavedLanguage();

// Anywhere in the app
const title = t('home.title');
await changeLanguage('tr');
```

## Features

- ✅ **Modular Structure**: Each component handles its own responsibility
- ✅ **TypeScript Support**: Full type safety
- ✅ **JSON Files**: Translations in separate files
- ✅ **AsyncStorage**: Language preference persisted
- ✅ **Context API**: Easy usage in React components
- ✅ **Standalone**: Can be used without Context
- ✅ **Error Handling**: Fallback for missing translations
- ✅ **Performance**: Lazy loading and optimizations

## Adding Translations

1. Add translation to `locales/en.json` and `locales/tr.json` files
2. You can use nested keys: `"settings.title"`
3. Use in component as `t('settings.title')`

## Adding Languages

1. Add new language to `Language` type in `types.ts`
2. Import new language file in `translations.ts`
3. Update `isValidLanguage` function in `utils.ts`
4. Create JSON file for new language

## Best Practices

- Keep translation keys short and understandable
- Use nested structure for organization
- Use fallback mechanism for missing translations
- Notify users about language changes
- Prevent unnecessary re-renders for performance
