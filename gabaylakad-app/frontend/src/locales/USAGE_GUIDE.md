# Dynamic Language System - Usage Guide

The application now supports dynamic language switching with:
- **English** (en)
- **Filipino / Tagalog** (fil)

Languages are stored in: `src/locales/`

## 1. Basic Usage in Components

```tsx
import React from 'react';
import { useLanguage } from '../context/LanguageContext';

const ExampleComponent: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div>
      {/* Display text using the t() function */}
      <h1>{t('dashboard.title')}</h1>
      <p>{t('dashboard.welcome')}</p>

      {/* Get current language */}
      <p>Current Language: {language}</p>

      {/* Change language programmatically */}
      <button onClick={() => setLanguage('en')}>English</button>
      <button onClick={() => setLanguage('fil')}>Filipino</button>
    </div>
  );
};
```

## 2. Accessing Translations Object

```tsx
import { useLanguage } from '../context/LanguageContext';

const AnotherComponent: React.FC = () => {
  const { translations } = useLanguage();

  // You can access the entire translations object
  return (
    <div>
      <p>{translations.header?.dashboard}</p>
      <p>{translations.auth?.login}</p>
    </div>
  );
};
```

## 3. Translation File Structure

Translation files (`en.json`, `fil.json`) are organized hierarchically:

```json
{
  "common": { ... },
  "header": { ... },
  "auth": { ... },
  "dashboard": { ... },
  "location": { ... },
  "history": { ... },
  "profile": { ... },
  "alerts": { ... },
  "errors": { ... },
  "buttons": { ... }
}
```

**Usage in components:**
```tsx
t('common.language')
t('header.dashboard')
t('auth.login')
t('dashboard.welcome')
t('buttons.save')
t('errors.loading')
```

## 4. How to Add New Translations

1. Update the relevant `.json` file in `src/locales/`
2. Add your key to the appropriate section:

```json
// Example: src/locales/en.json
{
  "dashboard": {
    "title": "Dashboard",
    "welcome": "Welcome",
    "newKey": "New Translation"  // <- Add this
  }
}
```

3. Use in your component:
```tsx
const { t } = useLanguage();
<h2>{t('dashboard.newKey')}</h2>
```

4. **Important:** Make sure to add the same key to `fil.json` file!

## 5. Language Persistence

- Selected language is automatically saved to `localStorage`
- Key: `app-language`
- On app reload, the user's previous language choice is restored
- Default language if nothing is saved: **English** (`en`)

## 6. Context Methods

```tsx
const { language, setLanguage, t, translations } = useLanguage();
```

### Properties:
- **language** (Language): Current language code (`'en' | 'fil'`)
- **translations** (Translations): Full translation object for current language

### Methods:
- **setLanguage(lang: Language)**: Change the current language
- **t(key: string, defaultValue?: string)**: Get translation by key
  - Returns `defaultValue` if key not found
  - Returns key itself if no `defaultValue` provided
  - Supports nested keys with dot notation: `'dashboard.title'`

## 7. Example: Using in Header Component

```tsx
export const HeaderExample: React.FC = () => {
  const { t } = useLanguage();

  const navItems = [
    { key: 'dashboard', label: t('header.dashboard') },
    { key: 'history', label: t('header.history') },
    { key: 'location', label: t('header.location') },
    { key: 'profile', label: t('header.profile') },
  ];

  return (
    <nav>
      {navItems.map(item => (
        <a key={item.key}>{item.label}</a>
      ))}
    </nav>
  );
};
```

## 8. Language Selector Implementation

Located at: `src/components/ProfileComp/LanguageSelector.tsx`

The language selector automatically:
- ✅ Loads the currently selected language
- ✅ Changes language when user selects a new one
- ✅ Saves the selection to `localStorage`
- ✅ Updates UI instantly across all components using `useLanguage` hook

## 9. File Structure

```
src/
├── context/
│   └── LanguageContext.tsx       (Global language state + useLanguage hook)
├── locales/
│   ├── en.json                   (English translations)
│   ├── fil.json                  (Filipino translations)
│   └── USAGE_GUIDE.md            (This file)
└── components/
    └── ProfileComp/
        └── LanguageSelector.tsx  (Language switcher component)
```

## 10. Key Features

✅ **Zero Runtime Overhead** - Uses Context API (built-in React)
✅ **Fully Typed** - TypeScript support throughout
✅ **Persistent** - Language choice saved to localStorage
✅ **Scalable** - Easy to add more languages by creating new JSON files
✅ **Simple Hook** - Just import `useLanguage` and use `t()` function
✅ **Nested Keys** - Supports dot notation for nested translations

## Example: Adding a New Language

To add a 4th language (e.g., Spanish):

1. Create `src/locales/es.json` with all the same keys as other files
2. Update `src/context/LanguageContext.tsx`:

```tsx
export type Language = 'en' | 'fil' | 'es';  // Add 'es'

import es from '../locales/es.json';

const translationMap: Record<Language, Translations> = {
  en,
  fil,
  es,  // Add this
};
```

3. Update validation in `setLanguageState`:

```tsx
return (savedLang && ['en', 'fil', 'es'].includes(savedLang) ? savedLang : 'en');
```

4. Update the languages array in `LanguageSelector.tsx`:

```tsx
const languages = [
  { code: 'en', name: 'English' },
  { code: 'fil', name: 'Filipino (Tagalog)' },
  { code: 'es', name: 'Spanish' },  // Add this
];
```

Done! Your new language is now available.
