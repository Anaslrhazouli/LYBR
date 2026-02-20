import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { enUS, fr } from 'date-fns/locale';

import en from './locales/en.json';
import frTranslation from './locales/fr.json';

// Map i18n language codes to date-fns locales
export const dateFnsLocales = {
  en: enUS,
  fr: fr,
};

export const getDateLocale = () => {
  return dateFnsLocales[i18n.language] || enUS;
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      fr: { translation: frTranslation },
    },
    fallbackLng: 'fr',
    interpolation: {
      escapeValue: false, // React already escapes
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
    },
  });

export default i18n;
