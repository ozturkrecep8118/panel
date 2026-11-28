import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import tr from './locales/tr.json';
import en from './locales/en.json';

const getStoredLanguage = () => {
    const saved = localStorage.getItem('appLanguage');
    return saved || 'tr';
};

const resources = {
    tr: { translation: tr },
    en: { translation: en }
};

i18n.use(initReactI18next).init({
    resources,
    lng: getStoredLanguage(),
    fallbackLng: 'tr',
    interpolation: {
        escapeValue: false
    }
});

export default i18n;
