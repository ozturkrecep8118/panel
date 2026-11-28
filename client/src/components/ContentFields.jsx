import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { Upload, X, Minus, Plus, ChevronDown, Check } from 'lucide-react';
import api from '../services/api';
import Flag from './Flag';

const uploadMedia = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', 'content');
    const token = localStorage.getItem('authToken');
    const response = await api.post('/admin/media/upload', formData, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' },
        timeout: 0
    });
    const url = response.data?.data?.url;
    if (!url) throw new Error('Upload failed');
    return url;
};

export const TagsInput = ({ value = [], onChange, placeholder, sensitive }) => {
    const [input, setInput] = useState('');
    const list = Array.isArray(value) ? value : [];

    const addTag = () => {
        const tag = input.trim();
        if (tag && !list.some((item) => item.toLowerCase() === tag.toLowerCase())) {
            onChange([...list, tag]);
        }
        setInput('');
    };

    const removeTag = (tag) => onChange(list.filter((item) => item !== tag));

    const handleKey = (e) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            addTag();
        } else if (e.key === 'Backspace' && !input && list.length) {
            removeTag(list[list.length - 1]);
        }
    };

    return (
        <div className="cm-tags">
            {list.map((tag, i) => (
                <span className="cm-tag" key={i}>
                    {sensitive ? '••••••' : tag}
                    <button type="button" className="cm-tag-remove" onClick={() => removeTag(tag)} title="Kaldır">
                        <X size={11} />
                    </button>
                </span>
            ))}
            <input
                className="cm-tags-input"
                type="text"
                value={input}
                placeholder={list.length ? '' : placeholder}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKey}
                onBlur={addTag}
            />
        </div>
    );
};

export const DragDropImage = ({ value, onChange }) => {
    const { t } = useTranslation();
    const [dragActive, setDragActive] = useState(false);
    const dropRef = useRef(null);

    const handleFiles = async (files) => {
        const file = Array.from(files || [])[0];
        if (!file) return;
        try {
            const url = await uploadMedia(file);
            onChange(url);
        } catch (err) {
            toast.error(err.response?.data?.message || t('common.error'));
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setDragActive(false);
        handleFiles(e.dataTransfer.files);
    };

    const handleDrag = (e) => {
        e.preventDefault();
        setDragActive(e.type === 'dragenter' || e.type === 'dragover');
    };

    const clickDrop = () => {
        dropRef.current?.click();
    };

    return (
        <>
            {value ? (
                <div className="cm-image-preview">
                    <img src={value} alt="" />
                    <div className="cm-image-actions">
                        <span className="cm-chip" onClick={clickDrop}><Upload size={13} /> {t('common.save')}</span>
                        <span className="cm-chip cm-chip--danger" onClick={() => onChange('')}><X size={13} /> {t('common.remove')}</span>
                    </div>
                </div>
            ) : (
                <div
                    className={`cm-dragdrop-zone${dragActive ? ' cm-dragdrop-zone--active' : ''}`}
                    onClick={clickDrop}
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={handleDrop}
                >
                    <div className="cm-dragdrop-icon"><Upload size={22} /></div>
                    <div className="cm-dragdrop-text">{dragActive ? t('pages.cmDropImage') : t('pages.cmImageDragHint')}</div>
                    <div className="cm-dragdrop-hint">{t('pages.cmDropImageHint')}</div>
                </div>
            )}
            <input ref={dropRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleFiles(e.target.files)} />
        </>
    );
};

export const RoomInput = ({ value, onChange, options }) => {
    const { t } = useTranslation();
    const list = Array.isArray(options) && options.length ? options : ['1+1', '2+1', '3+1', '3+2', '4+2'];

    return (
        <div className="cm-select-wrap">
            <select
                value={value || ''}
                onChange={(e) => onChange(e.target.value)}
            >
                <option value="">{t('pages.cmSelectRoom')}</option>
                {list.map((opt) => {
                    const label = typeof opt === 'object' ? opt.label : opt;
                    const val = typeof opt === 'object' ? opt.value : opt;
                    return (
                        <option key={val} value={val}>
                            {typeof opt === 'object' ? `${val} · ${t?.(`pages.${label}`)}` : `${label} Oda`}
                        </option>
                    );
                })}
            </select>
        </div>
    );
};

export const MultiSelect = ({ value = [], onChange, options = [], placeholder, rawLabels = false }) => {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const list = Array.isArray(value) ? value : [];

    const toggle = (val) => {
        if (list.includes(val)) {
            onChange(list.filter((v) => v !== val));
        } else {
            onChange([...list, val]);
        }
    };

    const labelOf = (val) => {
        const opt = options.find((o) => (typeof o === 'object' ? o.value === val : o === val));
        if (!opt) return val;
        if (typeof opt === 'object') return rawLabels ? opt.label : t(`pages.${opt.label}`);
        return opt;
    };

    return (
        <div className="cm-multi">
            <button type="button" className="cm-multi-trigger" onClick={() => setOpen((o) => !o)}>
                <span className="cm-multi-trigger-label">
                    {list.length ? list.map(labelOf).join(', ') : (placeholder || t('pages.cmMultiSelectPh'))}
                </span>
                <ChevronDown size={15} className={`cm-multi-chevron${open ? ' open' : ''}`} />
            </button>
            {list.length > 0 && (
                <div className="cm-multi-chips">
                    {list.map((val) => (
                        <span className="cm-tag" key={val}>
                            {labelOf(val)}
                            <button type="button" className="cm-tag-remove" onClick={() => toggle(val)}><X size={11} /></button>
                        </span>
                    ))}
                </div>
            )}
            {open && (
                <div className="cm-multi-menu">
                    {options.map((opt) => {
                        const val = typeof opt === 'object' ? opt.value : opt;
                        const label = typeof opt === 'object' ? (rawLabels ? opt.label : t(`pages.${opt.label}`)) : opt;
                        const selected = list.includes(val);
                        return (
                            <button
                                type="button"
                                key={val}
                                className={`cm-multi-option${selected ? ' selected' : ''}`}
                                onClick={() => toggle(val)}
                            >
                                <span className="cm-multi-check">{selected && <Check size={13} />}</span>
                                {label}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

const GT_LANGUAGES = [
    { code: 'tr', name: 'Türkçe' },
    { code: 'en', name: 'English' },
    { code: 'de', name: 'Deutsch' },
    { code: 'fr', name: 'Français' },
    { code: 'es', name: 'Español' },
    { code: 'it', name: 'Italiano' },
    { code: 'pt', name: 'Português' },
    { code: 'ru', name: 'Русский' },
    { code: 'uk', name: 'Українська' },
    { code: 'nl', name: 'Nederlands' },
    { code: 'pl', name: 'Polski' },
    { code: 'sv', name: 'Svenska' },
    { code: 'da', name: 'Dansk' },
    { code: 'no', name: 'Norsk' },
    { code: 'fi', name: 'Suomi' },
    { code: 'cs', name: 'Čeština' },
    { code: 'sk', name: 'Slovenčina' },
    { code: 'hu', name: 'Magyar' },
    { code: 'ro', name: 'Rom?n?' },
    { code: 'bg', name: 'Български' },
    { code: 'sr', name: 'Српски' },
    { code: 'hr', name: 'Hrvatski' },
    { code: 'sl', name: 'Slovenščina' },
    { code: 'el', name: 'Ελληνικά' },
    { code: 'ar', name: 'العربية' },
    { code: 'fa', name: 'فارسی' },
    { code: 'he', name: 'עברית' },
    { code: 'ur', name: 'اردو' },
    { code: 'hi', name: 'हिन्दी' },
    { code: 'zh', name: '中文' },
    { code: 'ja', name: '日本語' },
    { code: 'ko', name: '한국어' },
    { code: 'th', name: 'ไทย' },
    { code: 'vi', name: 'Tiếng Việt' },
    { code: 'id', name: 'Bahasa Indonesia' },
    { code: 'ms', name: 'Bahasa Melayu' },
    { code: 'az', name: 'Azərbaycan dili' },
    { code: 'kk', name: 'Қазақ тілі' },
    { code: 'uz', name: 'Oʻzbekcha' },
    { code: 'tt', name: 'Татар' },
    { code: 'ka', name: 'ქართული' },
    { code: 'hy', name: 'Հայերեն' },
    { code: 'mk', name: 'Македонски' },
    { code: 'sq', name: 'Shqip' },
    { code: 'bs', name: 'Bosanski' },
    { code: 'lt', name: 'Lietuvių' },
    { code: 'lv', name: 'Latviešu' },
    { code: 'et', name: 'Eesti' },
    { code: 'af', name: 'Afrikaans' },
    { code: 'sw', name: 'Kiswahili' },
    { code: 'cy', name: 'Cymraeg' },
    { code: 'ga', name: 'Gaeilge' }
];

export const LanguagePicker = ({ value = [], onChange, siteLanguages = [] }) => {
    const { t } = useTranslation();
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const list = Array.isArray(value) ? value.map((c) => String(c).toLowerCase()) : [];

    const nameOf = (code) => {
        const site = siteLanguages.find((l) => String(l.code).toLowerCase() === code);
        if (site) return site.name;
        const cat = GT_LANGUAGES.find((l) => l.code === code);
        if (cat) return cat.name;
        return code.toUpperCase();
    };

    const toggle = (code) => {
        const c = String(code).toLowerCase().trim();
        if (!c) return;
        onChange(list.includes(c) ? list.filter((x) => x !== c) : [...list, c]);
    };

    const q = query.trim().toLowerCase();
    const siteExtra = q ? [] : siteLanguages
        .filter((l) => l.active !== false && !list.includes(String(l.code).toLowerCase()))
        .map((l) => ({ code: String(l.code).toLowerCase(), name: l.name }));
    const catalogMatches = GT_LANGUAGES
        .filter((l) => l.code.includes(q) || l.name.toLowerCase().includes(q))
        .filter((l) => !list.includes(l.code));
    const suggestions = [...siteExtra, ...catalogMatches].filter(
        (l, i, arr) => arr.findIndex((x) => x.code === l.code) === i
    );

    return (
        <div className="cm-lang-pick">
            {list.length > 0 && (
                <div className="cm-lang-pills">
                    {list.map((code) => (
                        <span
                            className="cm-lang-pill on"
                            key={code}
                            title={t('pages.cmGtRemoveLang')}
                            onClick={() => toggle(code)}
                        >
                            <Flag lang={code} size="sm" />
                            <span>{nameOf(code)}</span>
                            <X size={12} />
                        </span>
                    ))}
                </div>
            )}
            <div className="cm-lang-pick-search">
                <input
                    type="text"
                    value={query}
                    placeholder={t('pages.cmGtSearchLangPh')}
                    onFocus={() => setOpen(true)}
                    onBlur={() => setTimeout(() => setOpen(false), 150)}
                    onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && query.trim()) {
                            e.preventDefault();
                            toggle(query);
                            setQuery('');
                            setOpen(false);
                        }
                    }}
                />
            </div>
            {open && (
                <div className="cm-lang-pick-menu">
                    {suggestions.length ? suggestions.map((l) => (
                        <button
                            type="button"
                            className="cm-lang-pick-option"
                            key={l.code}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => toggle(l.code)}
                        >
                            <Flag lang={l.code} size="sm" />
                            <span>{l.name}</span>
                            <em>{l.code}</em>
                        </button>
                    )) : (
                        <div className="cm-lang-pick-empty">
                            {q && !GT_LANGUAGES.some((l) => l.code === q)
                                ? t('pages.cmGtPressEnterAdd', { code: query.trim() })
                                : t('pages.cmGtNoLang')}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export const FileInput = ({ value, onChange, accept = '*', maxSizeMB }) => {
    const { t } = useTranslation();
    const [dragActive, setDragActive] = useState(false);
    const fileRef = useRef(null);

    const handleFiles = async (files) => {
        const file = Array.from(files || [])[0];
        if (!file) return;
        if (maxSizeMB && file.size > maxSizeMB * 1024 * 1024) {
            toast.error(t('pages.cmFileTooLarge', { max: maxSizeMB }));
            return;
        }
        onChange({ name: file.name, size: file.size, type: file.type });
    };

    const humanSize = (bytes) => {
        if (!bytes) return '';
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    return (
        <div className="cm-file-wrap">
            {value ? (
                <div className="cm-file-item">
                    <div className="cm-file-info">
                        <span className="cm-file-name">{value.name}</span>
                        <span className="cm-file-size">{humanSize(value.size)}</span>
                    </div>
                    <button type="button" className="cm-icon-btn" onClick={() => onChange(null)} title={t('common.remove')}>
                        <X size={14} />
                    </button>
                </div>
            ) : (
                <div
                    className={`cm-dragdrop-zone cm-dragdrop-zone--sm${dragActive ? ' cm-dragdrop-zone--active' : ''}`}
                    onClick={() => fileRef.current?.click()}
                    onDragEnter={(e) => { e.preventDefault(); setDragActive(true); }}
                    onDragOver={(e) => e.preventDefault()}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(e) => { e.preventDefault(); setDragActive(false); handleFiles(e.dataTransfer.files); }}
                >
                    <div className="cm-dragdrop-icon"><Upload size={18} /></div>
                    <div className="cm-dragdrop-text">{dragActive ? t('pages.cmDropFile') : t('pages.cmFileDragHint')}</div>
                    {maxSizeMB && <div className="cm-dragdrop-hint">{t('pages.cmMaxSize', { max: maxSizeMB })}</div>}
                </div>
            )}
            <input ref={fileRef} type="file" accept={accept} style={{ display: 'none' }} onChange={(e) => handleFiles(e.target.files)} />
        </div>
    );
};
