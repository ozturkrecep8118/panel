import { createContext, useContext, useState } from 'react';
import { DEFAULT_LANGUAGES } from '../config/languages';

const LanguageContext = createContext({
    languages: [],
    setLanguages: () => {}
});

export const LanguageProvider = ({ children }) => {
    const [languages, setLanguages] = useState([]);

    return (
        <LanguageContext.Provider value={{ languages, setLanguages }}>
            {children}
        </LanguageContext.Provider>
    );
};

export const useLanguages = () => useContext(LanguageContext);

export const getActiveForeignLanguages = (languages = []) =>
    languages.filter((lang) => lang.active !== false && !lang.isMain);
