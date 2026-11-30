import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import fr from './locales/fr.json';
import sv from './locales/sv.json';

export const resources = {
  en: { translation: en },
  fr: { translation: fr },
  sv: { translation: sv },
} as const;

export const supportedLanguages = ['en', 'fr', 'sv'] as const;
export type SupportedLanguage = (typeof supportedLanguages)[number];
export const defaultLanguage: SupportedLanguage = 'en';

export function resolveLanguage(code: string | null | undefined): SupportedLanguage {
  return supportedLanguages.find((language) => language === code) ?? defaultLanguage;
}

const i18n = createInstance();

i18n.use(initReactI18next).init({
  resources,
  lng: resolveLanguage(getLocales()[0].languageCode),
  fallbackLng: defaultLanguage,
  interpolation: { escapeValue: false },
  initAsync: false,
});

export default i18n;
