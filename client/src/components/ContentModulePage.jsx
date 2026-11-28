import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import ReactQuill from 'react-quill';
import {
    Plus, Search, Trash2, Pencil, ArrowUp, ArrowDown, RotateCcw, X, Check,
    Upload, Globe, Image as ImageIcon, CheckCircle2, ShieldOff, ShieldCheck,
    Building, FolderKanban, Handshake, MessageCircleQuestion, Newspaper,
    UsersRound, Cookie, Languages, LayoutGrid, List, Loader2, GripVertical,
    Download, CheckSquare, Square, ChevronDown, AlertTriangle, Palette, Minus, Star, Info
} from 'lucide-react';
import api from '../services/api';
import { getApiOrigin } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguages } from '../context/LanguageContext';
import Flag from './Flag';
import EmptyState from './EmptyState';
import { CONTENT_MODULES } from '../config/contentModules';
import { TagsInput, DragDropImage, RoomInput, MultiSelect, FileInput } from './ContentFields';

const MODULE_ICON = {
    Building, FolderKanban, Handshake, MessageCircleQuestion, Newspaper, UsersRound
};

const safeJson = (value, fallback) => {
    if (value === null || value === undefined) return fallback;
    if (typeof value === 'object') return value;
    try {
        return JSON.parse(value);
    } catch (e) {
        return fallback;
    }
};

const stripHtml = (html = '') => {
    const div = document.createElement('div');
    div.innerHTML = html;
    return (div.textContent || div.innerText || '').trim();
};

const trimText = (text = '', max = 110) => {
    const s = stripHtml(text);
    return s.length > max ? s.slice(0, max).trim() + 'â€¦' : s;
};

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
    if (field.type === 'tel' && !/^[\+]?[\d\s\-\(\)]{7,}$/.test(value)) {
        return t('pages.cmFieldInvalidPhone');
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

const ContentModulePage = ({ module }) => {
    const config = CONTENT_MODULES[module];
    const { t } = useTranslation();
    const { user } = useAuth();
    const { languages } = useLanguages();

    const mainLang = (languages.find((l) => l.isMain)?.code || 'tr').toLowerCase();
    const foreignLangs = languages.filter((l) => l.active !== false && l.code.toLowerCase() !== mainLang);

    const perm = user?.permissions?.[config.key];
    const canAdd = !perm || perm.can_add;
    const canEdit = !perm || perm.can_edit;
    const canDelete = !perm || perm.can_delete;

    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [showTrash, setShowTrash] = useState(false);
    const [trashItems, setTrashItems] = useState([]);
    const [drawer, setDrawer] = useState(null);
    const [saving, setSaving] = useState(false);
    const [view, setView] = useState('grid');
    const [selected, setSelected] = useState(new Set());
    const [sortBy, setSortBy] = useState('default');
    const [showBulkBar, setShowBulkBar] = useState(false);
    const [showSortMenu, setShowSortMenu] = useState(false);
    const [draggedItem, setDraggedItem] = useState(null);
    const [dragOverItem, setDragOverItem] = useState(null);
    const [fieldErrors, setFieldErrors] = useState({});
    const [confirmDialog, setConfirmDialog] = useState(null);
    const fileRef = useRef(null);
    const galleryFileRef = useRef(null);
    const fileFieldRef = useRef({});
    const sortMenuRef = useRef(null);

    const endpoint = `/admin/content-modules/${config.key}`;

    const load = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('authToken');
            const res = await api.get(endpoint, { headers: { Authorization: `Bearer ${token}` } });
            setItems(res.data?.data || []);
        } catch (err) {
            toast.error(t('common.error'));
        } finally {
            setLoading(false);
        }
    };

    const loadTrash = async () => {
        try {
            const token = localStorage.getItem('authToken');
            const res = await api.get(`${endpoint}/trash`, { headers: { Authorization: `Bearer ${token}` } });
            setTrashItems(res.data?.data || []);
        } catch (err) {
            toast.error(t('common.error'));
        }
    };

    useEffect(() => { load(); }, [module]);
    useEffect(() => { if (showTrash) loadTrash(); }, [showTrash]);
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (sortMenuRef.current && !sortMenuRef.current.contains(e.target)) setShowSortMenu(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        setShowBulkBar(selected.size > 0);
    }, [selected]);

    const blankForm = () => ({
        title: '',
        image: '',
        extra: {},
        translations: {}
    });

    const openAdd = () => {
        if (!canAdd) return;
        setDrawer({ mode: 'add', form: blankForm() });
        setFieldErrors({});
    };

    const openEdit = (item) => {
        if (!canEdit) return;
        const translations = safeJson(item.translations, {});
        let extra = safeJson(item.extra, {});
        if (!extra || typeof extra !== 'object') extra = {};
        setDrawer({
            mode: 'edit',
            id: item.id,
            form: { title: item.title || '', image: item.image || '', extra, translations }
        });
        setFieldErrors({});
    };

    const readField = (field) => {
        const d = drawer?.form;
        if (!d) return '';
        if (field.type === 'image') return d.image || '';
        if (field.trans) return d.translations?.[mainLang]?.[field.key] ?? '';
        return d.extra?.[field.key] ?? '';
    };

    const readTrans = (lang, field) => drawer?.form?.translations?.[lang]?.[field.key] ?? '';

    const writeField = (field, value) => {
        if (!drawer) return;
        const d = drawer.form;
        if (field.type === 'image') {
            setDrawer({ ...drawer, form: { ...d, image: value } });
        } else if (field.trans) {
            setDrawer({ ...drawer, form: { ...d, translations: { ...d.translations, [mainLang]: { ...d.translations?.[mainLang], [field.key]: value } } } });
        } else {
            setDrawer({ ...drawer, form: { ...d, extra: { ...d.extra, [field.key]: value } } });
        }
        setFieldErrors((prev) => ({ ...prev, [field.key]: null }));
    };

    const writeTrans = (lang, field, value) => {
        if (!drawer) return;
        const d = drawer.form;
        setDrawer({ ...drawer, form: { ...d, translations: { ...d.translations, [lang]: { ...d.translations?.[lang], [field.key]: value } } } });
    };

    const showField = (field) => {
        if (!field.condition) return true;
        const cond = field.condition;
        const targetVal = readField({ key: cond.field, type: 'text' });
        if (cond.equals !== undefined) return String(targetVal) === String(cond.equals);
        if (cond.notEquals !== undefined) return String(targetVal) !== String(cond.notEquals);
        if (cond.notEmpty) return Boolean(targetVal);
        if (cond.empty) return !targetVal;
        return true;
    };

    const handleImagePick = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const url = await uploadMedia(file);
            writeField({ type: 'image' }, url);
        } catch (err) {
            toast.error(t('common.error'));
        } finally {
            if (fileRef.current) fileRef.current.value = '';
        }
    };

    const triggerImage = (fieldKey) => {
        fileFieldRef.current.field = fieldKey;
        fileRef.current?.click();
    };

    const triggerGallery = () => {
        galleryFileRef.current?.click();
    };

    const handleGalleryPick = async (e, field) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        try {
            const urls = [];
            for (const file of files) {
                urls.push(await uploadMedia(file));
            }
            const current = readField(field);
            const list = Array.isArray(current) ? current : [];
            writeField(field, [...list, ...urls]);
        } catch (err) {
            toast.error(t('common.error'));
        } finally {
            e.target.value = '';
        }
    };

    const tagsToArray = (field) => {
        const v = readField(field);
        return Array.isArray(v) ? v : String(v || '').trim() ? String(v).split(',').map((s) => s.trim()).filter(Boolean) : [];
    };

    const clampCount = (base, field, delta) => {
        const current = Number(base) || (field.min ?? 0);
        const next = current + delta;
        const min = field.min ?? 0;
        const max = field.max ?? Infinity;
        return Math.min(max, Math.max(min, next));
    };

    const showCharCount = (field) => {
        if (!field.showCounter) return false;
        const tgt = ['text', 'textarea', 'url', 'email', 'tel'].includes(field.type);
        return tgt && Boolean(field.maxLength || field.maxLength === 0);
    };

    const charCount = (field) => {
        const v = readField(field);
        const len = v ? String(v).length : 0;
        return `${len}${field.maxLength ? ` / ${field.maxLength}` : ''}`;
    };

    const renderFieldValue = (field) => {
        const base = readField(field);
        switch (field.type) {
            case 'text':
            case 'url':
                return (
                    <input
                        type="text"
                        value={base || ''}
                        maxLength={field.maxLength}
                        placeholder={field.placeholder ? t(`pages.${field.placeholder}`) : ''}
                        onChange={(e) => writeField(field, e.target.value)}
                    />
                );
            case 'email':
                return (
                    <input
                        type="email"
                        value={base || ''}
                        maxLength={field.maxLength}
                        placeholder={field.placeholder ? t(`pages.${field.placeholder}`) : t('pages.cmEmailPh')}
                        onChange={(e) => writeField(field, e.target.value)}
                    />
                );
            case 'tel':
                return (
                    <input
                        type="tel"
                        value={base || ''}
                        maxLength={field.maxLength}
                        placeholder={field.placeholder ? t(`pages.${field.placeholder}`) : t('pages.cmPhonePh')}
                        onChange={(e) => writeField(field, e.target.value)}
                    />
                );
            case 'password':
                return (
                    <input
                        type="password"
                        value={base || ''}
                        placeholder={field.placeholder ? t(`pages.${field.placeholder}`) : t('pages.cmPasswordPh')}
                        onChange={(e) => writeField(field, e.target.value)}
                    />
                );
            case 'textarea':
                return (
                    <textarea
                        rows={3}
                        maxLength={field.maxLength}
                        value={base || ''}
                        onChange={(e) => writeField(field, e.target.value)}
                    />
                );
            case 'number':
                return (
                    <div className="cm-field-with-unit">
                        {field.prefix && <span className="cm-field-unit cm-field-unit--prefix">{field.prefix}</span>}
                        <input
                            type="number"
                            min={field.min}
                            max={field.max}
                            step={field.step}
                            value={base ?? ''}
                            onChange={(e) => writeField(field, e.target.value === '' ? '' : Number(e.target.value))}
                        />
                        {field.suffix && <span className="cm-field-unit cm-field-unit--suffix">{field.suffix}</span>}
                    </div>
                );
            case 'money':
                return (
                    <div className="cm-field-with-unit">
                        <span className="cm-field-unit cm-field-unit--prefix">{field.currency || 'â‚º'}</span>
                        <input
                            type="text"
                            inputMode="numeric"
                            value={base ?? ''}
                            placeholder={field.placeholder ? t(`pages.${field.placeholder}`) : ''}
                            onChange={(e) => {
                                const v = e.target.value.replace(/[^\d.,]/g, '');
                                writeField(field, v);
                            }}
                        />
                    </div>
                );
            case 'counter':
                return (
                    <div className="cm-counter">
                        <button type="button" className="cm-counter-btn" onClick={() => writeField(field, clampCount(base, field, -1))}>
                            <Minus size={14} />
                        </button>
                        <div className="cm-counter-value">
                            <span>{base ?? (field.min ?? 0)}</span>
                            {field.suffixLabel && <em>{field.suffixLabel}</em>}
                        </div>
                        <button type="button" className="cm-counter-btn" onClick={() => writeField(field, clampCount(base, field, 1))}>
                            <Plus size={14} />
                        </button>
                    </div>
                );
            case 'room':
                return (
                    <RoomInput
                        value={base || ''}
                        onChange={(val) => writeField(field, val)}
                        options={field.options}
                    />
                );
            case 'rating':
                return (
                    <div className="cm-rating">
                        {Array.from({ length: field.max || 5 }).map((_, i) => {
                            const val = Number(base) || 0;
                            return (
                                <button
                                    type="button"
                                    key={i}
                                    className={`cm-star${i < val ? ' on' : ''}`}
                                    onClick={() => writeField(field, i + 1)}
                                >
                                    <Star size={22} fill={i < val ? 'currentColor' : 'none'} />
                                </button>
                            );
                        })}
                        <span className="cm-rating-value">{Number(base) || 0} / {field.max || 5}</span>
                    </div>
                );
            case 'slider':
                return (
                    <div className="cm-slider">
                        <input
                            type="range"
                            min={field.min ?? 0}
                            max={field.max ?? 100}
                            step={field.step ?? 1}
                            value={Number(base) || (field.min ?? 0)}
                            onChange={(e) => writeField(field, Number(e.target.value))}
                        />
                        <div className="cm-slider-scale">
                            <span>{field.min ?? 0}</span>
                            <span className="cm-slider-value">{base ?? (field.min ?? 0)}{field.suffix || ''}</span>
                            <span>{field.max ?? 100}</span>
                        </div>
                    </div>
                );
            case 'toggle':
                return (
                    <div className="cm-toggle">
                        <label className="cm-toggle-row">
                            <div className="cm-toggle-wrap">
                                <input
                                    type="checkbox"
                                    checked={Boolean(base)}
                                    onChange={(e) => writeField(field, e.target.checked)}
                                />
                                <span className="cm-toggle-thumb" />
                            </div>
                            <span className="cm-toggle-status">{Boolean(base) ? t('pages.cmActive') : t('pages.cmInactive')}</span>
                        </label>
                    </div>
                );
            case 'select':
                return (
                    <div className="cm-select-wrap">
                        <select value={base || ''} onChange={(e) => writeField(field, e.target.value)}>
                            <option value="">{field.emptyLabel ? t(`pages.${field.emptyLabel}`) : t('pages.cmSelectPlaceholder')}</option>
                            {(field.options || []).map((opt) => (
                                <option key={opt.value} value={opt.value}>{t(`pages.${opt.label}`)}</option>
                            ))}
                        </select>
                        {field.custom && base && !(field.options || []).some((o) => o.value === base) && (
                            <input
                                type="text"
                                className="cm-select-custom"
                                value={base}
                                placeholder={t('pages.cmCustomValue')}
                                onChange={(e) => writeField(field, e.target.value)}
                            />
                        )}
                    </div>
                );
            case 'date':
                return (
                    <div className="cm-field-with-icon">
                        <input
                            type="date"
                            min={field.min}
                            max={field.max}
                            value={base || ''}
                            onChange={(e) => writeField(field, e.target.value)}
                        />
                    </div>
                );
            case 'datetime':
                return <input type="datetime-local" value={base || ''} onChange={(e) => writeField(field, e.target.value)} />;
            case 'time':
                return <input type="time" value={base || ''} onChange={(e) => writeField(field, e.target.value)} />;
            case 'multiselect':
                return (
                    <MultiSelect
                        value={Array.isArray(base) ? base : []}
                        onChange={(val) => writeField(field, val)}
                        options={field.options || []}
                        placeholder={field.placeholder ? t(`pages.${field.placeholder}`) : undefined}
                    />
                );
            case 'file':
                return (
                    <FileInput
                        value={base && typeof base === 'object' ? base : null}
                        onChange={(val) => writeField(field, val)}
                        accept={field.accept || '*'}
                        maxSizeMB={field.maxSizeMB}
                    />
                );
            case 'checkbox':
                return (
                    <label className="cm-check">
                        <input type="checkbox" checked={Boolean(base)} onChange={(e) => writeField(field, e.target.checked)} />
                        <span className="cm-check-box"><Check size={13} /></span>
                        <span>{t(`pages.${field.label}`)}</span>
                    </label>
                );
            case 'tags':
                return (
                    <TagsInput
                        value={Array.isArray(base) ? base : []}
                        onChange={(tags) => writeField(field, tags)}
                        placeholder={field.placeholder ? t(`pages.${field.placeholder}`) : t('pages.cmAddTag')}
                        sensitive={field.sensitive}
                    />
                );
            case 'richtext':
                return (
                    <div className="cm-richtext">
                        <ReactQuill theme="snow" value={base || ''} onChange={(v) => writeField(field, v)} />
                    </div>
                );
            case 'color':
                return (
                    <div className="cm-color-field">
                        <input
                            type="color"
                            value={base || '#000000'}
                            onChange={(e) => writeField(field, e.target.value)}
                            className="cm-color-input"
                        />
                        <input
                            type="text"
                            value={base || ''}
                            placeholder={field.placeholder ? t(`pages.${field.placeholder}`) : t('pages.cmColorPh')}
                            onChange={(e) => writeField(field, e.target.value)}
                            className="cm-color-text"
                        />
                    </div>
                );
            case 'image':
                return (
                    <DragDropImage
                        value={base || null}
                        onChange={(url) => writeField(field, url)}
                    />
                );
            case 'gallery':
                return (
                    <div className="cm-gallery">
                        <div className="cm-gallery-grid">
                            {(Array.isArray(base) ? base : []).map((url, i) => (
                                <div className="cm-gallery-cell" key={i}>
                                    <img src={url} alt="" />
                                    <button type="button" className="cm-gallery-remove" onClick={() => writeField(field, (Array.isArray(base) ? base : []).filter((_, j) => j !== i))}><X size={12} /></button>
                                </div>
                            ))}
                            <button type="button" className="cm-gallery-add" onClick={triggerGallery}><Plus size={18} /><span>{t('common.addItem')}</span></button>
                        </div>
                        <input ref={galleryFileRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={(e) => handleGalleryPick(e, field)} />
                    </div>
                );
            default:
                return <input value={base || ''} onChange={(e) => writeField(field, e.target.value)} />;
        }
    };

    const validateForm = () => {
        const errors = {};
        (config.fields || []).forEach((field) => {
            const value = field.type === 'image' ? drawer?.form?.image : (field.trans ? drawer?.form?.translations?.[mainLang]?.[field.key] : drawer?.form?.extra?.[field.key]);
            const error = validateField(field, value, t);
            if (error) errors[field.key] = error;
        });
        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const saveItem = async () => {
        if (!validateForm()) {
            toast.warn(t('pages.cmFieldRequired'));
            return;
        }
        const d = drawer.form;
        const title = (d.translations?.[mainLang]?.title || d.title || '').trim();
        if (!title) {
            toast.warn(t('common.emptyTitle'));
            return;
        }
        const payload = {
            title,
            image: d.image || null,
            active: 1,
            translations: d.translations,
            extra: d.extra
        };
        setSaving(true);
        try {
            const token = localStorage.getItem('authToken');
            if (drawer.mode === 'add') {
                await api.post(endpoint, payload, { headers: { Authorization: `Bearer ${token}` } });
            } else {
                await api.put(`${endpoint}/${drawer.id}`, payload, { headers: { Authorization: `Bearer ${token}` } });
            }
            toast.success(t('common.save'));
            setDrawer(null);
            await load();
        } catch (err) {
            toast.error(err.response?.data?.message || t('common.error'));
        } finally {
            setSaving(false);
        }
    };

    const toggleActive = async (item) => {
        if (!canEdit) return;
        setConfirmDialog({
            title: t('pages.cmConfirmStatusChange'),
            message: t('pages.cmConfirmStatusChange'),
            onConfirm: async () => {
                try {
                    const token = localStorage.getItem('authToken');
                    await api.put(`${endpoint}/${item.id}/status`, { active: item.active ? 0 : 1 }, { headers: { Authorization: `Bearer ${token}` } });
                    setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, active: item.active ? 0 : 1 } : it)));
                    toast.success(t('common.save'));
                } catch (err) {
                    toast.error(t('common.error'));
                }
            }
        });
    };

    const softDelete = async (item) => {
        if (!canDelete) return;
        setConfirmDialog({
            title: t('pages.cmConfirmDelete'),
            message: t('pages.cmConfirmDelete'),
            onConfirm: async () => {
                try {
                    const token = localStorage.getItem('authToken');
                    await api.delete(`${endpoint}/${item.id}`, { headers: { Authorization: `Bearer ${token}` } });
                    toast.success(item.title + ' â†’ ' + t('common.save'));
                    await load();
                } catch (err) {
                    toast.error(t('common.error'));
                }
            }
        });
    };

    const restore = async (item) => {
        try {
            const token = localStorage.getItem('authToken');
            await api.post(`${endpoint}/${item.id}/restore`, {}, { headers: { Authorization: `Bearer ${token}` } });
            await loadTrash();
            await load();
        } catch (err) {
            toast.error(t('common.error'));
        }
    };

    const purge = async (item) => {
        setConfirmDialog({
            title: t('pages.cmConfirmPurge'),
            message: t('pages.cmConfirmPurge'),
            danger: true,
            onConfirm: async () => {
                try {
                    const token = localStorage.getItem('authToken');
                    await api.delete(`${endpoint}/${item.id}/purge`, { headers: { Authorization: `Bearer ${token}` } });
                    await loadTrash();
                    toast.success(t('common.save'));
                } catch (err) {
                    toast.error(t('common.error'));
                }
            }
        });
    };

    const move = async (item, dir) => {
        const sorted = [...items].sort((a, b) => a.sort_order - b.sort_order);
        const idx = sorted.findIndex((it) => it.id === item.id);
        const target = idx + dir;
        if (target < 0 || target >= sorted.length) return;
        [sorted[idx], sorted[target]] = [sorted[target], sorted[idx]];
        const newItems = sorted.map((it, i) => ({ ...it, sort_order: i + 1 }));
        setItems(newItems);
        try {
            const token = localStorage.getItem('authToken');
            await api.put(`${endpoint}/reorder`, { items: newItems.map((it) => ({ id: it.id, sort_order: it.sort_order })) }, { headers: { Authorization: `Bearer ${token}` } });
        } catch (err) {
            toast.error(t('common.error'));
            await load();
        }
    };

    const handleDragStart = (e, item) => {
        setDraggedItem(item);
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e, item) => {
        e.preventDefault();
        setDragOverItem(item);
    };

    const handleDrop = async (e, targetItem) => {
        e.preventDefault();
        if (!draggedItem || draggedItem.id === targetItem.id) {
            setDraggedItem(null);
            setDragOverItem(null);
            return;
        }
        const sorted = [...items].sort((a, b) => a.sort_order - b.sort_order);
        const fromIdx = sorted.findIndex((it) => it.id === draggedItem.id);
        const toIdx = sorted.findIndex((it) => it.id === targetItem.id);
        const [moved] = sorted.splice(fromIdx, 1);
        sorted.splice(toIdx, 0, moved);
        const newItems = sorted.map((it, i) => ({ ...it, sort_order: i + 1 }));
        setItems(newItems);
        setDraggedItem(null);
        setDragOverItem(null);
        try {
            const token = localStorage.getItem('authToken');
            await api.put(`${endpoint}/reorder`, { items: newItems.map((it) => ({ id: it.id, sort_order: it.sort_order })) }, { headers: { Authorization: `Bearer ${token}` } });
        } catch (err) {
            toast.error(t('common.error'));
            await load();
        }
    };

    const handleDragEnd = () => {
        setDraggedItem(null);
        setDragOverItem(null);
    };

    const toggleSelect = (id) => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const toggleSelectAll = () => {
        if (selected.size === filtered.length) {
            setSelected(new Set());
        } else {
            setSelected(new Set(filtered.map((it) => it.id)));
        }
    };

    const bulkActivate = async () => {
        if (!selected.size) return;
        setConfirmDialog({
            title: t('pages.cmConfirmBulkStatus', { count: selected.size }),
            message: t('pages.cmConfirmBulkStatus', { count: selected.size }),
            onConfirm: async () => {
                try {
                    const token = localStorage.getItem('authToken');
                    for (const id of selected) {
                        await api.put(`${endpoint}/${id}/status`, { active: 1 }, { headers: { Authorization: `Bearer ${token}` } });
                    }
                    setSelected(new Set());
                    await load();
                    toast.success(t('common.save'));
                } catch (err) {
                    toast.error(t('common.error'));
                }
            }
        });
    };

    const bulkDeactivate = async () => {
        if (!selected.size) return;
        setConfirmDialog({
            title: t('pages.cmConfirmBulkStatus', { count: selected.size }),
            message: t('pages.cmConfirmBulkStatus', { count: selected.size }),
            onConfirm: async () => {
                try {
                    const token = localStorage.getItem('authToken');
                    for (const id of selected) {
                        await api.put(`${endpoint}/${id}/status`, { active: 0 }, { headers: { Authorization: `Bearer ${token}` } });
                    }
                    setSelected(new Set());
                    await load();
                    toast.success(t('common.save'));
                } catch (err) {
                    toast.error(t('common.error'));
                }
            }
        });
    };

    const bulkDelete = async () => {
        if (!selected.size) return;
        setConfirmDialog({
            title: t('pages.cmConfirmBulkDelete', { count: selected.size }),
            message: t('pages.cmConfirmBulkDelete', { count: selected.size }),
            danger: true,
            onConfirm: async () => {
                try {
                    const token = localStorage.getItem('authToken');
                    for (const id of selected) {
                        await api.delete(`${endpoint}/${id}`, { headers: { Authorization: `Bearer ${token}` } });
                    }
                    setSelected(new Set());
                    await load();
                    toast.success(t('common.save'));
                } catch (err) {
                    toast.error(t('common.error'));
                }
            }
        });
    };

    const exportData = async (format) => {
        try {
            const dataToExport = filtered.map((item) => {
                const row = { id: item.id, title: item.title, active: item.active, sort_order: item.sort_order };
                const extra = safeJson(item.extra, {});
                Object.keys(extra).forEach((k) => { row[k] = extra[k]; });
                const trans = safeJson(item.translations, {});
                Object.keys(trans).forEach((lang) => {
                    Object.keys(trans[lang]).forEach((k) => { row[`${lang}_${k}`] = trans[lang][k]; });
                });
                return row;
            });

            if (format === 'csv') {
                const headers = Object.keys(dataToExport[0] || {});
                const csvRows = [headers.join(',')];
                dataToExport.forEach((row) => {
                    csvRows.push(headers.map((h) => `"${String(row[h] || '').replace(/"/g, '""')}"`).join(','));
                });
                const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${config.key}_export.csv`;
                a.click();
                URL.revokeObjectURL(url);
            } else {
                const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${config.key}_export.json`;
                a.click();
                URL.revokeObjectURL(url);
            }
            toast.success(t('common.exportSuccess'));
        } catch (err) {
            toast.error(t('common.exportError'));
        }
    };

    const filtered = useMemo(() => {
        let list = items;
        if (statusFilter === 'active') list = list.filter((it) => it.active);
        if (statusFilter === 'inactive') list = list.filter((it) => !it.active);
        if (search.trim()) {
            const q = search.trim().toLowerCase();
            list = list.filter((it) => {
                const text = ((it.title || '') + ' ' + (config.listField ? trimText(readRowExtra(it, config.listField.key)) : '')).toLowerCase();
                return text.includes(q);
            });
        }
        if (sortBy === 'name') list = [...list].sort((a, b) => (a.title || '').localeCompare(b.title || '', 'tr'));
        else if (sortBy === 'date') list = [...list].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
        else if (sortBy === 'status') list = [...list].sort((a, b) => b.active - a.active);
        else list = [...list].sort((a, b) => a.sort_order - b.sort_order);
        return list;
    }, [items, search, statusFilter, sortBy]);

    const Icon = MODULE_ICON[config.icon] || FolderKanban;

    const readRowExtra = (item, key) => {
        const extra = safeJson(item.extra, {});
        return extra?.[key] ?? '';
    };

    const readRowTrans = (item, key) => {
        const trans = safeJson(item.translations, {});
        return trans?.[mainLang]?.[key] ?? trans?.[Object.keys(trans)[0] || '']?.[key] ?? '';
    };

    const rowSnippet = (item) => {
        const f = config.listField;
        if (!f) return '';
        const raw = f.key === 'title' ? item.title : (readRowTrans(item, f.key) || readRowExtra(item, f.key));
        return trimText(raw, 90);
    };

    const renderItemCard = (item, trash = false) => (
        <div
            className={`cm-card${item.active ? '' : ' cm-card--off'}${trash ? ' cm-card--trash' : ''}${draggedItem?.id === item.id ? ' cm-card--dragging' : ''}${dragOverItem?.id === item.id ? ' cm-card--dragover' : ''}`}
            key={item.id}
            draggable={!trash && canEdit}
            onDragStart={(e) => handleDragStart(e, item)}
            onDragOver={(e) => handleDragOver(e, item)}
            onDrop={(e) => handleDrop(e, item)}
            onDragEnd={handleDragEnd}
        >
            <div className="cm-card-media">
                {item.image ? <img src={item.image} alt="" /> : <div className="cm-card-media-empty"><Icon size={22} /></div>}
                {trash ? (
                    <span className="cm-trash-badge"><Trash2 size={12} /> {t('pages.cmTrash')}</span>
                ) : (
                    <>
                        <label className={`cm-mini-toggle${item.active ? ' on' : ''}`}>
                            <input type="checkbox" checked={Boolean(item.active)} onChange={() => canEdit && toggleActive(item)} />
                            <span className="cm-mini-thumb" />
                        </label>
                        {!trash && canEdit && (
                            <label className="cm-card-select" onClick={(e) => e.stopPropagation()}>
                                <input
                                    type="checkbox"
                                    checked={selected.has(item.id)}
                                    onChange={() => toggleSelect(item.id)}
                                />
                                <span className="cm-card-select-box">
                                    {selected.has(item.id) ? <CheckSquare size={14} /> : <Square size={14} />}
                                </span>
                            </label>
                        )}
                    </>
                )}
            </div>
            <div className="cm-card-body">
                <div className="cm-card-title">{item.title}</div>
                <div className="cm-card-snippet">{rowSnippet(item)}</div>
                <div className="cm-card-meta">
                    {item.extra?.property_type ? <span className="cm-tag">{readDisplay(item, 'property_type')}</span> : null}
                    {item.extra?.price ? <span className="cm-tag cm-tag--accent">{item.extra.price}</span> : null}
                </div>
            </div>
            {trash ? (
                <div className="cm-card-actions">
                    <button type="button" className="cm-icon-btn" title={t('pages.restore')} onClick={() => restore(item)}><RotateCcw size={16} /></button>
                    <button type="button" className="cm-icon-btn cm-icon-btn--danger" title={t('pages.purge')} onClick={() => purge(item)}><Trash2 size={16} /></button>
                </div>
            ) : (
                <div className="cm-card-actions">
                    <span className="cm-drag-handle" title={t('pages.cmDragToReorder')}><GripVertical size={15} /></span>
                    <button type="button" className="cm-icon-btn" title="YukarÄ±" onClick={() => canEdit && move(item, -1)}><ArrowUp size={15} /></button>
                    <button type="button" className="cm-icon-btn" title="AÅŸaÄŸÄ±" onClick={() => canEdit && move(item, 1)}><ArrowDown size={15} /></button>
                    <button type="button" className="cm-icon-btn" title={t('common.save')} onClick={() => openEdit(item)}><Pencil size={15} /></button>
                    <button type="button" className="cm-icon-btn cm-icon-btn--danger" title={t('common.save')} onClick={() => softDelete(item)}><Trash2 size={15} /></button>
                </div>
            )}
        </div>
    );

    const readDisplay = (item, key) => {
        const f = (config.fields || []).find((x) => x.key === key);
        if (!f || f.type !== 'select') return '';
        const opt = (f.options || []).find((o) => o.value === item.extra?.[key]);
        return opt ? t(`pages.${opt.label}`) : item.extra?.[key] || '';
    };

    return (
        <div className="page cm-page">
            <div className="cm-header">
                <div className="cm-header-text">
                    <div className="cm-header-icon"><Icon size={22} /></div>
                    <div>
                        <h2 className="page-title">{t(`pages.${config.plural}`)}</h2>
                        <p className="cm-header-desc">{t(`pages.${config.plural}Desc`)}</p>
                    </div>
                </div>
                {canAdd && (
                    <button type="button" className="btn btn-primary" onClick={openAdd}>
                        <Plus size={16} /> {t(`pages.${config.plural}Add`)}
                    </button>
                )}
            </div>

            <div className="card cm-card-panel">
                <div className="cm-toolbar">
                    <div className="cm-search">
                        <Search size={15} />
                        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('pages.cmSearchPh')} />
                    </div>
                    <div className="cm-filters">
                        {['all', 'active', 'inactive'].map((f) => (
                            <button
                                key={f}
                                type="button"
                                className={`cm-filter-chip${statusFilter === f ? ' on' : ''}`}
                                onClick={() => setStatusFilter(f)}
                            >
                                {t(`pages.${f === 'all' ? 'cmStatusAll' : f === 'active' ? 'cmStatusActive' : 'cmStatusInactive'}`)}
                            </button>
                        ))}
                    </div>
                    <div className="cm-view-switch">
                        <button type="button" className={`cm-view-btn${view === 'grid' ? ' on' : ''}`} onClick={() => setView('grid')}><LayoutGrid size={16} /></button>
                        <button type="button" className={`cm-view-btn${view === 'list' ? ' on' : ''}`} onClick={() => setView('list')}><List size={16} /></button>
                    </div>
                    <div className="cm-sort-wrap" ref={sortMenuRef}>
                        <button type="button" className="cm-sort-btn" onClick={() => setShowSortMenu(!showSortMenu)}>
                            <ChevronDown size={14} /> {t('pages.cmSortBy')}
                        </button>
                        {showSortMenu && (
                            <div className="cm-sort-menu">
                                {[
                                    { value: 'default', label: t('pages.sortDefault') },
                                    { value: 'name', label: t('pages.cmSortName') },
                                    { value: 'date', label: t('pages.cmSortDate') },
                                    { value: 'status', label: t('pages.cmSortStatus') }
                                ].map((opt) => (
                                    <button key={opt.value} type="button" className={`cm-sort-option${sortBy === opt.value ? ' active' : ''}`} onClick={() => { setSortBy(opt.value); setShowSortMenu(false); }}>
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="cm-export-group">
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => exportData('csv')}><Download size={14} /> CSV</button>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => exportData('json')}><Download size={14} /> JSON</button>
                    </div>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowTrash(true)}>
                        <Trash2 size={14} /> {t('pages.cmTrash')}
                    </button>
                </div>

                {showBulkBar && (
                    <div className="cm-bulk-bar">
                        <span className="cm-bulk-count">{t('pages.cmSelected', { count: selected.size })}</span>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={bulkActivate}><CheckCircle2 size={14} /> {t('pages.cmBulkActivate')}</button>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={bulkDeactivate}><ShieldOff size={14} /> {t('pages.cmBulkDeactivate')}</button>
                        <button type="button" className="btn btn-ghost btn-sm cm-bulk-delete" onClick={bulkDelete}><Trash2 size={14} /> {t('pages.cmBulkDelete')}</button>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected(new Set())}><X size={14} /> {t('pages.cmBulkCancel')}</button>
                    </div>
                )}

                <div className="cm-count">
                    {filtered.length} {t('common.records')}
                    {!showBulkBar && canEdit && (
                        <button type="button" className="cm-select-all-btn" onClick={toggleSelectAll}>
                            {selected.size === filtered.length ? <CheckSquare size={14} /> : <Square size={14} />}
                        </button>
                    )}
                </div>

                {loading ? (
                    <div className="cm-skeleton-grid">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <div className="cm-skeleton-card" key={i}>
                                <div className="cm-skeleton-media shimmer" />
                                <div className="cm-skeleton-body">
                                    <div className="cm-skeleton-line shimmer" style={{ width: '70%' }} />
                                    <div className="cm-skeleton-line shimmer" style={{ width: '90%' }} />
                                    <div className="cm-skeleton-line shimmer" style={{ width: '40%' }} />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : filtered.length === 0 ? (
                    <EmptyState title={t(`pages.${config.emptyText}`)} description={t('pages.cmEmptyDesc')} />
                ) : view === 'grid' ? (
                    <div className="cm-grid">{filtered.map((item) => renderItemCard(item))}</div>
                ) : (
                    <div className="cm-list">
                        {filtered.map((item) => (
                            <div
                                className={`cm-row${item.active ? '' : ' cm-row--off'}${draggedItem?.id === item.id ? ' cm-row--dragging' : ''}${dragOverItem?.id === item.id ? ' cm-row--dragover' : ''}`}
                                key={item.id}
                                draggable={canEdit}
                                onDragStart={(e) => handleDragStart(e, item)}
                                onDragOver={(e) => handleDragOver(e, item)}
                                onDrop={(e) => handleDrop(e, item)}
                                onDragEnd={handleDragEnd}
                            >
                                {canEdit && (
                                    <label className="cm-row-select" onClick={(e) => e.stopPropagation()}>
                                        <input type="checkbox" checked={selected.has(item.id)} onChange={() => toggleSelect(item.id)} />
                                        <span className="cm-card-select-box">
                                            {selected.has(item.id) ? <CheckSquare size={14} /> : <Square size={14} />}
                                        </span>
                                    </label>
                                )}
                                <span className="cm-drag-handle"><GripVertical size={14} /></span>
                                <div className="cm-row-media">{item.image ? <img src={item.image} alt="" /> : <div className="cm-card-media-empty"><Icon size={18} /></div>}</div>
                                <div className="cm-row-main">
                                    <div className="cm-card-title">{item.title}</div>
                                    <div className="cm-card-snippet">{rowSnippet(item)}</div>
                                </div>
                                <span className={`cm-status${item.active ? ' on' : ''}`}>{item.active ? t('pages.cmActive') : t('pages.cmInactive')}</span>
                                <div className="cm-card-actions">
                                    <button type="button" className="cm-icon-btn" title="YukarÄ±" onClick={() => canEdit && move(item, -1)}><ArrowUp size={15} /></button>
                                    <button type="button" className="cm-icon-btn" title="AÅŸaÄŸÄ±" onClick={() => canEdit && move(item, 1)}><ArrowDown size={15} /></button>
                                    <button type="button" className="cm-icon-btn" title={t('common.save')} onClick={() => openEdit(item)}><Pencil size={15} /></button>
                                    <button type="button" className="cm-icon-btn cm-icon-btn--danger" title={t('common.save')} onClick={() => softDelete(item)}><Trash2 size={15} /></button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {drawer && (
                <div className="cm-overlay" onClick={() => !saving && setDrawer(null)}>
                    <div className="cm-drawer" onClick={(e) => e.stopPropagation()}>
                        <div className="cm-drawer-head">
                            <div>
                                <span className={`cm-drawer-head-badge${drawer.mode === 'add' ? ' add' : ' edit'}`}>
                                    {drawer.mode === 'add' ? <Plus size={11} /> : <Pencil size={11} />}
                                    {drawer.mode === 'add' ? t('pages.cmModeAdd') : t('pages.cmModeEdit')}
                                </span>
                            </div>
                            <h3>{drawer.mode === 'add' ? t(`pages.${config.plural}Add`) : drawer.form.title || t(`pages.${config.singular}`)}</h3>
                            <button type="button" className="cm-icon-btn" onClick={() => !saving && setDrawer(null)}><X size={18} /></button>
                        </div>
                        <div className="cm-drawer-body">
                            {(() => {
                                const groups = {};
                                config.fields.forEach((field) => {
                                    const g = field.section || 'general';
                                    if (!groups[g]) groups[g] = [];
                                    groups[g].push(field);
                                });
                                return Object.keys(groups).map((groupKey) => (
                                    <div className="cm-field-group" key={groupKey}>
                                        <div className="cm-field-group-title">{t(`pages.cmFieldGroup${groupKey.charAt(0).toUpperCase()}${groupKey.slice(1)}`)}</div>
                                        {groups[groupKey].map((field) => (
                                            showField(field) && (
                                                <div className={`cm-field${fieldErrors[field.key] ? ' cm-field--error' : ''}`} key={field.key}>
                                                    <div className="cm-field-head">
                                                        <label className="cm-field-label">
                                                            {t(`pages.${field.label}`)}
                                                            {field.trans && <span className="cm-trans-badge"><Languages size={11} /> {t('common.multiLang')}</span>}
                                                            {field.required && <span className="cm-required">*</span>}
                                                        </label>
                                                        {field.help && (
                                                            <span className="cm-tooltip" data-tip={t(`pages.${field.help}`)}>
                                                                <Info size={14} />
                                                            </span>
                                                        )}
                                                    </div>
                                                    {field.description && <p className="cm-field-desc">{t(`pages.${field.description}`)}</p>}
                                                    {renderFieldValue(field)}
                                                    {showCharCount(field) && <span className="cm-char-count">{charCount(field)}</span>}
                                                    {fieldErrors[field.key] && <span className="cm-field-error shake">{fieldErrors[field.key]}</span>}
                                                    {field.trans && field.type !== 'image' && (
                                                        <div className="cm-trans-list">
                                                            {foreignLangs.map((lang) => (
                                                                <div className="cm-trans-row" key={lang.code}>
                                                                    <span className="cm-trans-flag"><Flag lang={lang.code} size="sm" /></span>
                                                                    {field.type === 'richtext' ? (
                                                                        <div className="cm-richtext cm-richtext--sm">
                                                                            <ReactQuill theme="snow" value={readTrans(lang.code.toLowerCase(), field) || ''} onChange={(v) => writeTrans(lang.code.toLowerCase(), field, v)} />
                                                                        </div>
                                                                    ) : field.type === 'textarea' ? (
                                                                        <textarea rows={2} maxLength={field.maxLength} value={readTrans(lang.code.toLowerCase(), field) || ''} onChange={(e) => writeTrans(lang.code.toLowerCase(), field, e.target.value)} />
                                                                    ) : (
                                                                        <input type="text" maxLength={field.maxLength} value={readTrans(lang.code.toLowerCase(), field) || ''} onChange={(e) => writeTrans(lang.code.toLowerCase(), field, e.target.value)} placeholder={lang.name} />
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            )
                                        ))}
                                    </div>
                                ));
                            })()}
                            <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImagePick} />
                        </div>
                        <div className="cm-drawer-foot">
                            <button type="button" className="btn btn-ghost" onClick={() => !saving && setDrawer(null)}>{t('common.cancel')}</button>
                            <button type="button" className="btn btn-primary" disabled={saving} onClick={saveItem}>
                                {saving ? <Loader2 size={16} className="spin" /> : <Check size={16} />} {t('common.save')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showTrash && (
                <div className="cm-overlay" onClick={() => setShowTrash(false)}>
                    <div className="cm-drawer cm-drawer--modal" onClick={(e) => e.stopPropagation()}>
                        <div className="cm-drawer-head">
                            <h3>{t('pages.cmTrash')}</h3>
                            <button type="button" className="cm-icon-btn" onClick={() => setShowTrash(false)}><X size={18} /></button>
                        </div>
                        <div className="cm-drawer-body">
                            {trashItems.length === 0 ? (
                                <EmptyState title={t('pages.cmTrashEmpty')} />
                            ) : (
                                <div className="cm-grid">{trashItems.map((item) => renderItemCard(item, true))}</div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {confirmDialog && (
                <div className="cm-overlay cm-overlay--confirm" onClick={() => setConfirmDialog(null)}>
                    <div className="cm-confirm-dialog" onClick={(e) => e.stopPropagation()}>
                        <div className={`cm-confirm-icon${confirmDialog.danger ? ' danger' : ''}`}>
                            <AlertTriangle size={28} />
                        </div>
                        <h3 className="cm-confirm-title">{confirmDialog.title}</h3>
                        <p className="cm-confirm-message">{confirmDialog.message}</p>
                        <div className="cm-confirm-actions">
                            <button type="button" className="btn btn-ghost" onClick={() => setConfirmDialog(null)}>{t('common.cancel')}</button>
                            <button type="button" className={`btn ${confirmDialog.danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => { confirmDialog.onConfirm(); setConfirmDialog(null); }}>
                                {t('common.confirm')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ContentModulePage;







