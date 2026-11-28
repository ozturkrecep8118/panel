import { getActiveForeignLanguages, useLanguages } from '../context/LanguageContext';
import Flag from './Flag';

const TranslationInputs = ({ getValue, onChange, multiline = false, rows = 3 }) => {
    const { languages } = useLanguages();
    const foreignLanguages = getActiveForeignLanguages(languages);

    if (!foreignLanguages.length) return null;

    return (
        <>
            {foreignLanguages.map((lang) => (
                <div className="translation-field" key={lang.code}>
                    <span className="translation-tag">
                        <Flag lang={lang} size="sm" />
                    </span>
                    {multiline ? (
                        <textarea
                            rows={rows}
                            value={getValue(lang.code) || ''}
                            placeholder={`${lang.name} karşılığı`}
                            onChange={(e) => onChange(lang.code, e.target.value)}
                        />
                    ) : (
                        <input
                            type="text"
                            value={getValue(lang.code) || ''}
                            placeholder={`${lang.name} karşılığı`}
                            onChange={(e) => onChange(lang.code, e.target.value)}
                        />
                    )}
                </div>
            ))}
        </>
    );
};

export default TranslationInputs;
