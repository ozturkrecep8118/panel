import { useState } from 'react';
import { Globe } from 'lucide-react';

const FLAG_CODE_OVERRIDES = {
    en: 'gb',
    cy: 'gb-wls',
    ar: 'sa',
    zh: 'cn',
    ja: 'jp',
    ko: 'kr',
    el: 'gr',
    he: 'il',
    fa: 'ir',
    hi: 'in',
    ur: 'pk',
    bn: 'bd',
    ms: 'my',
    cs: 'cz',
    uk: 'ua',
    ka: 'ge',
    hy: 'am',
    tt: 'ru',
    sw: 'ke',
    af: 'za',
    ca: 'es',
    eu: 'es',
    gl: 'es',
    da: 'dk',
    ga: 'ie'
};

const Flag = ({ lang, size = 'md' }) => {
    const raw = typeof lang === 'string' ? lang : lang?.code;
    const key = String(raw || '').toLowerCase();
    const code = FLAG_CODE_OVERRIDES[key] || key;
    const [failed, setFailed] = useState(false);

    return (
        <span className={`flag-wrap flag-${size}`} title={raw ? String(raw).toUpperCase() : undefined}>
            <span className="flag-fallback">
                <Globe size={size === 'sm' ? 10 : 13} />
            </span>
            {code && !failed ? (
                <img
                    className="flag-img"
                    src={`https://flagcdn.com/w40/${code}.png`}
                    alt=""
                    loading="lazy"
                    draggable={false}
                    onError={() => setFailed(true)}
                />
            ) : null}
        </span>
    );
};

export default Flag;
