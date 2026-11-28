import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import ReactQuill from 'react-quill';
import { Check, Cookie, Languages, AtSign, Loader2, Globe, Camera, AlertTriangle, Palette, Minus, Plus, Star, ThumbsUp, ChevronDown } from 'lucide-react';
import api from '../services/api';
import { useLanguages } from '../context/LanguageContext';
import Flag from '../components/Flag';
import FloatingSaveBar from '../components/FloatingSaveBar';
import { SIMPLE_MODULES } from '../config/contentModules';
import { TagsInput, DragDropImage, RoomInput, FileInput, LanguagePicker } from '../components/ContentFields';

const ICONS = { Cookie, Languages, AtSign, Instagram: Camera, Facebook: ThumbsUp };

const safeJson = (value, fallback) => {
    if (value === null || value === undefined) return fallback;
    if (typeof value === 'object') return value;
    try {
        return JSON.parse(value);
    } catch (e) {
        return fallback;
    }
};

const deriveCleanUsername = (value) => String(value || '')
    .trim()
    .replace(/^@/, '')
    .replace(/^https?:\/\/(?:www\.)?instagram\.com\//i, '')
    .replace(/[/?#].*$/, '');

const deriveCleanFbPage = (value) => String(value || '')
    .trim()
    .replace(/^@/, '')
    .replace(/^https?:\/\/(?:www\.)?facebook\.com\//i, '')
    .replace(/^https?:\/\/(?:www\.)?fb\.com\//i, '')
    .replace(/[/?#].*$/, '');

const buildIgEmbed = (username) =>
    `<iframe src="https://www.instagram.com/${username}/embed/" width="100%" height="480" style="border:0;max-width:540px" scrolling="no" allowtransparency="true"></iframe>`;

const buildFbEmbed = (page) =>
    `<div id="fb-root"></div>\n<script async defer crossorigin="anonymous" src="https://connect.facebook.net/tr_TR/sdk.js#xfbml=1&version=v21.0"></script>\n<div class="fb-page" data-href="https://www.facebook.com/${page}" data-tabs="timeline" data-width="500" data-height="600" data-small-header="false" data-adapt-container-width="true" data-hide-cover="false" data-show-facepile="true"></div>`;

const DERIVE = {
    instagramFeed: {
        nameKey: 'username',
        deriveClean: deriveCleanUsername,
        buildUrl: (n) => `https://instagram.com/${n}`,
        buildEmbed: buildIgEmbed
    },
    facebookFeed: {
        nameKey: 'page',
        deriveClean: deriveCleanFbPage,
        buildUrl: (n) => `https://www.facebook.com/${n}`,
        buildEmbed: buildFbEmbed
    }
};

const DEFAULT_COOKIE_TITLE = {
    tr: 'Ã‡erez AydÄ±nlatma Metni',
    en: 'Cookie Policy'
};

const DEFAULT_COOKIE_CONTENT = {
    tr: '<p>Bu web sitesi, size en iyi deneyimi sunmak ve ziyaretÃ§i trafiÄŸini analiz etmek amacÄ±yla Ã§erezler kullanmaktadÄ±r. Oturum Ã§erezleri siteyi sorunsuz kullanabilmeniz iÃ§in gereklidir; analitik Ã§erezler ise iÃ§eriÄŸimizi geliÅŸtirmemize yardÄ±mcÄ± olur. Ã‡erezleri kabul ederek daha verimli bir gezinme deneyimi elde edebilir, dilerseniz tarayÄ±cÄ± ayarlarÄ±nÄ±zdan Ã§erez tercihlerinizi dilediÄŸiniz zaman deÄŸiÅŸtirebilirsiniz.</p>',
    en: '<p>This website uses cookies to give you the best experience and to analyse visitor traffic. Session cookies are necessary for the site to work smoothly, while analytics cookies help us improve our content. By accepting cookies you can enjoy a more efficient browsing experience, and you may change your cookie preferences in your browser settings at any time.</p>'
};

const validateField = (field, value, t) => {
    if (field.required && (!value || (typeof value === 'string' && !value.trim()))) {
        return t('pages.cmFieldRequired');
    }
    if (!value || value === '') return null;
    if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        return t('pages.cmFieldInvalidEmail');
    }
    if (field.type === 'url' && !/^https?:\/\/.+/.test(value)) {
        return t('pages.cmFieldInvalidUrl');
    }
    if (field.pattern && typeof value === 'string' && !new RegExp(field.pattern).test(value)) {
        return t('pages.cmFieldInvalidPattern');
    }
    if ((field.type === 'number' || field.type === 'counter' || field.type === 'slider' || field.type === 'money') && value !== '' && !Number.isNaN(Number(value))) {
        const num = Number(value);
        if (field.min !== undefined && num < field.min) return t('pages.cmFieldMinValue', { min: field.min });
        if (field.max !== undefined && num > field.max) return t('pages.cmFieldMaxValue', { max: field.max });
    }
    if (field.minLength && value && String(value).length < field.minLength) {
        return t('pages.cmFieldMinLength', { min: field.minLength });
    }
    if (field.maxLength && value && String(value).length > field.maxLength) {
        return t('pages.cmFieldMaxLength', { max: field.maxLength });
    }
    return null;
};

const SimpleContentPage = ({ module, embedded = false }) => {
    const config = SIMPLE_MODULES[module];
    const { t } = useTranslation();
    const { languages } = useLanguages();
    const mainLang = (languages.find((l) => l.isMain)?.code || 'tr').toLowerCase();
    const foreignLangs = languages.filter((l) => l.active !== false && l.code.toLowerCase() !== mainLang);

    const Icon = ICONS[config.icon] || Globe;

    const [data, setData] = useState({ active: false });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [dirty, setDirty] = useState(false);
    const [savedData, setSavedData] = useState(null);
    const [fieldErrors, setFieldErrors] = useState({});
    const [confirmDialog, setConfirmDialog] = useState(null);
    const fileRef = useRef(null);
    const urlTouched = useRef(false);
    const embedTouched = useRef(false);
    const [previewSrcDoc, setPreviewSrcDoc] = useState('');
    const [igLoaded, setIgLoaded] = useState(false);
    const [fbLoaded, setFbLoaded] = useState(false);

    const endpoint = `/admin/simple-content/${config.key}`;

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            setLoading(true);
            try {
                const token = localStorage.getItem('authToken');
                const res = await api.get(endpoint, { headers: { Authorization: `Bearer ${token}` } });
                if (!cancelled) {
                    let loadedData = res.data?.data || {};
                    loadedData = { ...loadedData, active: loadedData.active === undefined ? true : Boolean(loadedData.active) };
                    if (module === 'cookiePolicy') {
                        const saved = loadedData.translations?.[mainLang] || {};
                        loadedData = {
                            ...loadedData,
                            translations: {
                                ...loadedData.translations,
                                [mainLang]: {
                                    title: String(saved.title || '').trim() || (DEFAULT_COOKIE_TITLE[mainLang] || DEFAULT_COOKIE_TITLE.tr),
                                    content: String(saved.content || '').trim() || (DEFAULT_COOKIE_CONTENT[mainLang] || DEFAULT_COOKIE_CONTENT.tr)
                                }
                            }
                        };
                    }
                    const auto = DERIVE[module];
                    if (auto) {
                        const clean = auto.deriveClean(loadedData[auto.nameKey]);
                        const savedUrl = String(loadedData.url || '').trim();
                        urlTouched.current = Boolean(savedUrl) && savedUrl.toLowerCase() !== auto.buildUrl(clean).toLowerCase();
                        const savedEmbed = String(loadedData.embedCode || '').trim();
                        embedTouched.current = Boolean(savedEmbed) && clean && savedEmbed !== auto.buildEmbed(clean);
                    }
                    setData(loadedData);
                    setSavedData(JSON.stringify(loadedData));
                }
            } catch (err) {
                if (!cancelled) toast.error(t('common.error'));
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        load();
        return () => { cancelled = true; };
    }, [module]);

    useEffect(() => {
        if (module !== 'facebookFeed') return;
        if (document.getElementById('fb-jssdk')) return;
        const script = document.createElement('script');
        script.id = 'fb-jssdk';
        script.src = 'https://connect.facebook.net/tr_TR/sdk.js#xfbml=1&version=v21.0';
        script.async = true;
        document.body.appendChild(script);
    }, [module]);

    useEffect(() => {
        if (module !== 'facebookFeed' || !data.embedCode) {
            setPreviewSrcDoc('');
            return;
        }
        const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0}</style></head><body>${data.embedCode}</body></html>`;
        const timer = setTimeout(() => setPreviewSrcDoc(html), 350);
        return () => clearTimeout(timer);
    }, [data.embedCode, module]);

    useEffect(() => {
        setFbLoaded(false);
    }, [previewSrcDoc]);

    useEffect(() => {
        setIgLoaded(false);
    }, [module, data.embedCode]);

    if (loading) {
        return (
            <div className="page cm-page">
                <div className="cm-loading"><Loader2 size={22} className="spin" /> {t('common.loading')}</div>
            </div>
        );
    }

    const set = (key, value) => {
        const auto = DERIVE[module];
        if (auto && key === 'url') {
            urlTouched.current = true;
        }
        if (auto && key === 'embedCode') {
            embedTouched.current = true;
        }
        setData((prev) => {
            const next = { ...prev, [key]: value };
            if (auto && key === auto.nameKey) {
                const clean = auto.deriveClean(value);
                if (clean && !urlTouched.current) next.url = auto.buildUrl(clean);
                if (clean && !embedTouched.current) next.embedCode = auto.buildEmbed(clean);
            }
            return next;
        });
        setDirty(true);
        setFieldErrors((prev) => ({ ...prev, [key]: null }));
    };

    const setTrans = (lang, key, value) => {
        setData((prev) => ({ ...prev, translations: { ...prev.translations, [lang]: { ...prev.translations?.[lang], [key]: value } } }));
        setDirty(true);
    };

    const setMain = (f, value) => {
        if (f.trans) setTrans(mainLang, f.key, value);
        else set(f.key, value);
    };

    const readField = (field) => {
        if (!data) return '';
        if (field.trans) return data.translations?.[mainLang]?.[field.key] ?? '';
        return data[field.key] ?? '';
    };

    const readTrans = (lang, field) => data?.translations?.[lang]?.[field.key] ?? '';

const readCookie = (key) => {
    const saved = readField({ key, trans: true }) || (data && data[key]);
    if (saved && typeof saved === 'string' && saved.trim()) return saved;
    if (key === 'title') return DEFAULT_COOKIE_TITLE[mainLang] || DEFAULT_COOKIE_TITLE.tr;
    return DEFAULT_COOKIE_CONTENT[mainLang] || DEFAULT_COOKIE_CONTENT.tr;
};

    const validateForm = () => {
        const errors = {};
        (config.fields || []).forEach((field) => {
            const value = field.trans ? data?.translations?.[mainLang]?.[field.key] : data?.[field.key];
            const error = validateField(field, value, t);
            if (error) errors[field.key] = error;
        });
        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const save = async () => {
        if (!validateForm()) {
            toast.warn(t('pages.cmFieldRequired'));
            return;
        }
        setSaving(true);
        try {
            const token = localStorage.getItem('authToken');
            const res = await api.put(endpoint, { data }, { headers: { Authorization: `Bearer ${token}` } });
            const newData = res.data?.data || data;
            setData(newData);
            setSavedData(JSON.stringify(newData));
            setDirty(false);
            toast.success(t('common.save'));
        } catch (err) {
            toast.error(err.response?.data?.message || t('common.error'));
        } finally {
            setSaving(false);
        }
    };

    const discard = () => {
        if (savedData !== null) {
            setData(JSON.parse(savedData));
            setDirty(false);
            setFieldErrors({});
        } else {
            document.location.reload();
        }
    };

    const clampCount = (base, f, delta) => {
        const current = Number(base) || (f.min ?? 0);
        const next = current + delta;
        const min = f.min ?? 0;
        const max = f.max ?? Infinity;
        return Math.min(max, Math.max(min, next));
    };

    const field = (f) => {
        const base = readField(f);
        const error = fieldErrors[f.key];
        switch (f.type) {
            case 'richtext':
                return (
                    <div className="cm-richtext">
                        <ReactQuill theme="snow" value={base || ''} onChange={(v) => setMain(f, v)} />
                    </div>
                );
            case 'select':
                return (
                    <select value={base || ''} onChange={(e) => set(f.key, e.target.value)}>
                        <option value="">â€”</option>
                        {(f.options || []).map((o) => (
                            <option key={o.value} value={o.value}>{t(`pages.${o.label}`)}</option>
                        ))}
                    </select>
                );
            case 'tags':
                return (
                    <TagsInput
                        value={Array.isArray(base) ? base : []}
                        onChange={(tags) => set(f.key, tags)}
                        placeholder={f.placeholder ? t(`pages.${f.placeholder}`) : t('pages.cmAddTag')}
                        sensitive={f.sensitive}
                    />
                );
            case 'multiselect':
                if (f.optionsFrom === 'languages') {
                    return (
                        <LanguagePicker
                            value={Array.isArray(base) ? base : []}
                            onChange={(val) => set(f.key, val)}
                            siteLanguages={languages}
                        />
                    );
                }
                return (
                    <MultiSelect
                        value={Array.isArray(base) ? base : []}
                        onChange={(val) => set(f.key, val)}
                        options={f.options || []}
                        placeholder={f.placeholder ? t(`pages.${f.placeholder}`) : undefined}
                    />
                );
            case 'file':
                return (
                    <FileInput
                        value={base && typeof base === 'object' ? base : null}
                        onChange={(val) => set(f.key, val)}
                        accept={f.accept || '*'}
                        maxSizeMB={f.maxSizeMB}
                    />
                );
            case 'datetime':
                return <input type="datetime-local" value={base || ''} onChange={(e) => set(f.key, e.target.value)} />;
            case 'time':
                return <input type="time" value={base || ''} onChange={(e) => set(f.key, e.target.value)} />;
            case 'checkbox':
                return (
                    <label className="cm-check">
                        <input type="checkbox" checked={Boolean(base)} onChange={(e) => set(f.key, e.target.checked)} />
                        <span className="cm-check-box"><Check size={13} /></span>
                        <span>{t(`pages.${f.label}`)}</span>
                    </label>
                );
            case 'toggle':
                return (
                    <div className="cm-toggle">
                        <label className="cm-toggle-row">
                            <div className="cm-toggle-wrap">
                                <input type="checkbox" checked={Boolean(base)} onChange={(e) => set(f.key, e.target.checked)} />
                                <span className="cm-toggle-thumb" />
                            </div>
                            <span className="cm-toggle-status">{Boolean(base) ? t('pages.cmActive') : t('pages.cmInactive')}</span>
                        </label>
                    </div>
                );
            case 'money':
                return (
                    <div className="cm-field-with-unit">
                        <span className="cm-field-unit cm-field-unit--prefix">{f.currency || 'â‚º'}</span>
                        <input
                            type="text"
                            inputMode="numeric"
                            value={base ?? ''}
                            placeholder={f.placeholder ? t(`pages.${f.placeholder}`) : ''}
                            onChange={(e) => {
                                const v = e.target.value.replace(/[^\d.,]/g, '');
                                set(f.key, v);
                            }}
                        />
                    </div>
                );
            case 'number':
                return (
                    <div className="cm-field-with-unit">
                        {f.prefix && <span className="cm-field-unit cm-field-unit--prefix">{f.prefix}</span>}
                        <input
                            type="number"
                            min={f.min}
                            max={f.max}
                            step={f.step}
                            value={base ?? ''}
                            onChange={(e) => set(f.key, e.target.value === '' ? '' : Number(e.target.value))}
                        />
                        {f.suffix && <span className="cm-field-unit cm-field-unit--suffix">{f.suffix}</span>}
                    </div>
                );
            case 'counter':
                return (
                    <div className="cm-counter">
                        <button type="button" className="cm-counter-btn" onClick={() => set(f.key, clampCount(base, f, -1))}>
                            <Minus size={14} />
                        </button>
                        <div className="cm-counter-value">
                            <span>{base ?? (f.min ?? 0)}</span>
                            {f.suffixLabel && <em>{t(`pages.${f.suffixLabel}`)}</em>}
                        </div>
                        <button type="button" className="cm-counter-btn" onClick={() => set(f.key, clampCount(base, f, 1))}>
                            <Plus size={14} />
                        </button>
                    </div>
                );
            case 'room':
                return (
                    <RoomInput
                        value={base || ''}
                        onChange={(val) => set(f.key, val)}
                        options={f.options}
                    />
                );
            case 'rating':
                return (
                    <div className="cm-rating">
                        {Array.from({ length: f.max || 5 }).map((_, i) => {
                            const val = Number(base) || 0;
                            return (
                                <button
                                    type="button"
                                    key={i}
                                    className={`cm-star${i < val ? ' on' : ''}`}
                                    onClick={() => set(f.key, i + 1)}
                                >
                                    <Star size={22} fill={i < val ? 'currentColor' : 'none'} />
                                </button>
                            );
                        })}
                        <span className="cm-rating-value">{Number(base) || 0} / {f.max || 5}</span>
                    </div>
                );
            case 'slider':
                return (
                    <div className="cm-slider">
                        <input
                            type="range"
                            min={f.min ?? 0}
                            max={f.max ?? 100}
                            step={f.step ?? 1}
                            value={Number(base) || (f.min ?? 0)}
                            onChange={(e) => set(f.key, Number(e.target.value))}
                        />
                        <div className="cm-slider-scale">
                            <span>{f.min ?? 0}</span>
                            <span className="cm-slider-value">{base ?? (f.min ?? 0)}{f.suffix || ''}</span>
                            <span>{f.max ?? 100}</span>
                        </div>
                    </div>
                );
            case 'color':
                return (
                    <div className="cm-color-field">
                        <input type="color" value={base || '#000000'} onChange={(e) => set(f.key, e.target.value)} className="cm-color-input" />
                        <input type="text" value={base || ''} placeholder={t('pages.cmColorPh')} onChange={(e) => set(f.key, e.target.value)} className="cm-color-text" />
                    </div>
                );
            case 'email':
                return (
                    <input type="email" value={base || ''} placeholder={t('pages.cmEmailPh')} onChange={(e) => set(f.key, e.target.value)} />
                );
            case 'tel':
                return (
                    <input type="tel" value={base || ''} placeholder={t('pages.cmPhonePh')} onChange={(e) => set(f.key, e.target.value)} />
                );
            case 'password':
                return (
                    <input type="password" value={base || ''} placeholder={t('pages.cmPasswordPh')} onChange={(e) => set(f.key, e.target.value)} />
                );
            case 'url':
                return (
                    <input type="url" value={base || ''} placeholder={f.placeholder || 'https://...'} onChange={(e) => set(f.key, e.target.value)} />
                );
            case 'lang':
                return (
                    <select value={base || ''} onChange={(e) => set(f.key, e.target.value)}>
                        <option value="">â€”</option>
                        {languages.filter((l) => l.active !== false).map((l) => (
                            <option key={l.code} value={String(l.code).toLowerCase()}>{l.name}</option>
                        ))}
                    </select>
                );
            default:
                return (
                    <input
                        type="text"
                        value={base || ''}
                        placeholder={f.placeholder ? t(`pages.${f.placeholder}`) : ''}
                        onChange={(e) => setMain(f, e.target.value)}
                    />
                );
        }
    };

    const gtLayout = String(data.layout || 'floating');
    const gtPos = String(data.position || 'bottom-right');
    const gtSelected = (Array.isArray(data.languages) ? data.languages : []).map((c) => String(c).toLowerCase()).filter(Boolean);
    const siteLangs = languages.filter((l) => l.active !== false);
    const gtPageLang = String(data.pageLanguage || '').toLowerCase() || (languages.find((l) => l.isMain)?.code || 'tr').toLowerCase();
    const gtPreviewLangs = (gtSelected.length ? gtSelected : siteLangs.map((l) => String(l.code).toLowerCase()))
        .map((code) => siteLangs.find((l) => String(l.code).toLowerCase() === code) || { code, name: code.toUpperCase() })
        .sort((a, b) => (String(a.code).toLowerCase() === gtPageLang ? -1 : String(b.code).toLowerCase() === gtPageLang ? 1 : 0));

    return (
        <div className="page cm-page">
            {!embedded && (
                <div className="cm-header">
                    <div className="cm-header-text">
                        <div className="cm-header-icon"><Icon size={22} /></div>
                        <div>
                            <h2 className="page-title">{t(`pages.${config.title}`)}</h2>
                            <p className="cm-header-desc">{t(`pages.${config.desc}`)}</p>
                        </div>
                    </div>
                </div>
            )}

            <div className="cm-simple-layout">
                <div className="cm-simple-card">
                    <div className="cm-simple-panel">
                        <div className="cm-simple-status">
                            <span className={`cm-big-badge${data.active ? ' on' : ''}`}>
                                {data.active ? t('common.active') : t('common.inactive')}
                            </span>
                            <label className={`cm-hero-switch${data.active ? ' on' : ''}`}>
                                <input type="checkbox" checked={Boolean(data.active)} onChange={(e) => set('active', e.target.checked)} />
                                <span className="cm-hero-thumb" />
                            </label>
                        </div>
                        <p className="cm-simple-hint">{t('pages.cmActiveHint')}</p>
                    </div>

                    <div className="cm-simple-form">
                        {(() => {
                            const groups = {};
                            config.fields.forEach((sf) => {
                                const g = sf.section || 'general';
                                if (!groups[g]) groups[g] = [];
                                groups[g].push(sf);
                            });
                            return Object.keys(groups).map((groupKey) => (
                                <div className="cm-field-group" key={groupKey}>
                                    <div className="cm-field-group-title">{t(`pages.cmFieldGroup${groupKey.charAt(0).toUpperCase()}${groupKey.slice(1)}`)}</div>
                                    {groups[groupKey].map((f) => (
                                        <div className={`cm-field${fieldErrors[f.key] ? ' cm-field--error' : ''}`} key={f.key}>
                                            <label className="cm-field-label">
                                                {t(`pages.${f.label}`)}
                                                {f.trans && <span className="cm-trans-badge"><Languages size={11} /> {t('common.multiLang')}</span>}
                                                {f.required && <span className="cm-required">*</span>}
                                            </label>
                                            {f.description && <p className="cm-field-desc">{t(`pages.${f.description}`)}</p>}
                                            {field(f)}
                                            {fieldErrors[f.key] && <span className="cm-field-error">{fieldErrors[f.key]}</span>}
                                            {f.trans && (
                                                <div className="cm-trans-list">
                                                    {foreignLangs.map((lang) => (
                                                        <div className="cm-trans-row" key={lang.code}>
                                                            <span className="cm-trans-flag"><Flag lang={lang.code} size="sm" /></span>
                                                            {f.type === 'richtext' ? (
                                                                <div className="cm-richtext cm-richtext--sm">
                                                                    <ReactQuill theme="snow" value={readTrans(lang.code.toLowerCase(), f) || ''} onChange={(v) => setTrans(lang.code.toLowerCase(), f.key, v)} />
                                                                </div>
                                                            ) : (
                                                                <input type="text" value={readTrans(lang.code.toLowerCase(), f) || ''} onChange={(e) => setTrans(lang.code.toLowerCase(), f.key, e.target.value)} placeholder={lang.name} />
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ));
                        })()}
                    </div>
                </div>

                <div className="cm-simple-card cm-preview-card">
                    <div className="cm-subhead">{t('pages.cmPreview')}</div>
                    {module === 'googleTranslate' && (
                        <div className="cm-preview-box">
                            <div className={`cm-gt-prev cm-gt-prev--${gtLayout} cm-gt-prev--${gtPos}`}>
                                <div className="cm-gt-pos">
                                    <div className="cm-gt-widget">
                                        <div className="cm-gt-widget-bar">
                                            <Globe size={15} />
                                            <span>{t('pages.cmGtSelectLang')}</span>
                                            <ChevronDown size={14} className="cm-gt-widget-chev" />
                                        </div>
                                        <div className="cm-gt-widget-list">
                                            {gtPreviewLangs.map((l) => (
                                                <div
                                                    className={`cm-gt-widget-lang${String(l.code).toLowerCase() === gtPageLang ? ' current' : ''}`}
                                                    key={l.code}
                                                >
                                                    <Flag lang={l.code} size="sm" />
                                                    <span>{l.name}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                    {module === 'instagramFeed' && (
                        <div className="cm-preview-box">
                            {data.username
                                ? (
                                    <div className="cm-ig-card">
                                        <div className="cm-ig-head">
                                            <div className="cm-ig-avatar"><AtSign size={18} /></div>
                                            <div><div className="cm-ig-name">@{data.username.replace(/^@/, '')}</div><div className="cm-ig-sub">Instagram</div></div>
                                        </div>
                                        {(() => {
                                            const srcMatch = String(data.embedCode || '').match(/src="([^"]+)"/) || null;
                                            return (
                                                <div className="cm-ig-embed-wrap">
                                                    {srcMatch ? (
                                                        <>
                                                            {!igLoaded && (
                                                                <div className="cm-ig-grid cm-ig-grid-back">
                                                                    {Array.from({ length: 6 }).map((_, i) => (
                                                                        <div className="cm-ig-tile" key={i}><ImageTone /></div>
                                                                    ))}
                                                                </div>
                                                            )}
                                                            <iframe
                                                                className="cm-ig-frame"
                                                                src={srcMatch[1]}
                                                                title="instagram-preview"
                                                                width="100%"
                                                                height="480"
                                                                onLoad={() => setIgLoaded(true)}
                                                            />
                                                        </>
                                                    ) : data.embedCode ? (
                                                        <div dangerouslySetInnerHTML={{ __html: data.embedCode }} />
                                                    ) : (
                                                        <div className="cm-ig-grid">
                                                            {Array.from({ length: 6 }).map((_, i) => (
                                                                <div className="cm-ig-tile" key={i}><ImageTone /></div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })()}
                                    </div>
                                )
                                : <div className="cm-preview-empty">{t('pages.cmIgPreviewEmpty')}</div>}
                        </div>
                    )}
                    {module === 'facebookFeed' && (
                        <div className="cm-preview-box">
                            {data.page
                                ? (
                                    <div className="cm-ig-card">
                                        <div className="cm-ig-head">
                                            <div className="cm-ig-avatar cm-fb-avatar"><ThumbsUp size={18} /></div>
                                            <div><div className="cm-ig-name">{data.page.replace(/^@/, '')}</div><div className="cm-ig-sub">Facebook</div></div>
                                        </div>
{data.embedCode
                                            ? (
                                                previewSrcDoc
                                                    ? (
                                                        <div className="cm-fb-embed-wrap">
                                                            {!fbLoaded && <div className="cm-fb-tile cm-fb-tile--back"><ThumbsUp size={26} /><span>{t('pages.cmFbPreviewWaiting')}</span></div>}
                                                            <iframe
                                                                title={`${config.key}-preview`}
                                                                className="cm-fb-frame"
                                                                scrolling="no"
                                                                srcDoc={previewSrcDoc}
                                                                onLoad={() => setFbLoaded(true)}
                                                            />
                                                        </div>
                                                    )
                                                    : <div className="cm-fb-tile"><Loader2 size={18} className="spin" /><span>{t('pages.cmFbPreviewWaiting')}</span></div>
                                            )
                                            : (
                                                <div className="cm-fb-tile"><ThumbsUp size={26} /><span>{t('pages.cmFbPreviewEmpty')}</span></div>
                                            )}
                                    </div>
                                )
                                : <div className="cm-preview-empty">{t('pages.cmFbPreviewEmpty')}</div>}
                        </div>
                    )}
                    {module === 'cookiePolicy' && (
                        <div className="cm-cookie-preview">
                            <div className="cm-cookie-site">
                                <div className="cm-cookie-site-head">
                                    <span className="cm-cookie-site-logo" />
                                    <span className="cm-cookie-site-link" />
                                    <span className="cm-cookie-site-link" />
                                    <span className="cm-cookie-site-link" />
                                </div>
                                <div className="cm-cookie-site-hero" />
                            </div>
                            <div className="cm-cookie-banner">
                                <div className="cm-cookie-banner-top">
                                    <span className="cm-cookie-banner-ic"><Cookie size={15} /></span>
                                    <span className="cm-cookie-banner-tt">{readCookie('title')}</span>
                                </div>
                                <div className="cm-cookie-banner-tx" dangerouslySetInnerHTML={{ __html: readCookie('content') }} />
                                <div className="cm-cookie-banner-btns">
                                    <button type="button" className="cm-cookie-btn cm-cookie-btn--ok">{t('pages.cmCookieAcceptAll')}</button>
                                    <button type="button" className="cm-cookie-btn cm-cookie-btn--no">{t('pages.cmCookieReject')}</button>
                                </div>
                            </div>
                            <div className="cm-cookie-text" dangerouslySetInnerHTML={{ __html: readCookie('content') }} />
                        </div>
                    )}
                </div>
            </div>

            <FloatingSaveBar visible={dirty} saving={saving} onSave={save} onDiscard={discard} />

            {confirmDialog && (
                <div className="cm-overlay cm-overlay--confirm" onClick={() => setConfirmDialog(null)}>
                    <div className="cm-confirm-dialog" onClick={(e) => e.stopPropagation()}>
                        <div className="cm-confirm-icon">
                            <AlertTriangle size={28} />
                        </div>
                        <h3 className="cm-confirm-title">{confirmDialog.title}</h3>
                        <p className="cm-confirm-message">{confirmDialog.message}</p>
                        <div className="cm-confirm-actions">
                            <button type="button" className="btn btn-ghost" onClick={() => setConfirmDialog(null)}>{t('common.cancel')}</button>
                            <button type="button" className="btn btn-primary" onClick={() => { confirmDialog.onConfirm(); setConfirmDialog(null); }}>
                                {t('common.confirm')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const ImageTone = () => (
    <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, #e2e8f0, #f1f5f9)', borderRadius: 8 }} />
);

export default SimpleContentPage;






