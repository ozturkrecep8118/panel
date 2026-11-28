import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import {
    ChevronDown,
    ChevronRight,
    CornerDownRight,
    Copy,
    Download,
    FileText,
    Folder,
    FolderOpen,
    Eye,
    EyeOff,
    Globe,
    GripVertical,
    Image as ImageIcon,
    Link2,
    Menu,
    Network,
    PanelBottom,
    Plus,
    Recycle,
    Search,
    SearchCode,
    Trash2,
    Upload,
    X
} from 'lucide-react';
import api, { getApiOrigin } from '../services/api';
import EmptyState from '../components/EmptyState';
import TranslationInputs from '../components/TranslationInputs';
import FloatingSaveBar from '../components/FloatingSaveBar';
import SaveSuccessModal from '../components/SaveSuccessModal';
import TrashModal from '../components/TrashModal';
import { useConfirm } from '../components/ConfirmModal';
import { toast } from 'react-toastify';

const emptyForm = {
    id: undefined,
    parent_id: '',
    slug: '',
    cover_image: '',
    icon_code: '',
    icon_image: '',
    extra_settings: '',
    sort_order: 0,
    show_in_menu: false,
    show_in_footer: false,
    is_indexed: true,
    status: true,
    title: '',
    summary: '',
    content: '',
    seo_title: '',
    seo_description: '',
    seo_keywords: '',
    translations: {}
};

const slugify = (text) => {
    const map = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'Ç': 'c', 'Ğ': 'g', 'İ': 'i', 'Ö': 'o', 'Ş': 's', 'Ü': 'u' };
    return String(text || '')
        .split('')
        .map((ch) => map[ch] || ch)
        .join('')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
};

const toAssetUrl = (url) => {
    if (!url) return '';
    if (/^https?:\/\//i.test(url)) return url;
    return `${getApiOrigin()}${url.startsWith('/') ? '' : '/'}${url}`;
};

const PagesPage = () => {
    const { t } = useTranslation();
    const { confirm } = useConfirm();

    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [showTrash, setShowTrash] = useState(false);
    const [trashedPages, setTrashedPages] = useState([]);

    const [form, setForm] = useState(emptyForm);
    const [savedForm, setSavedForm] = useState(emptyForm);
    const [translations, setTranslations] = useState({});
    const [savedTranslations, setSavedTranslations] = useState({});

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [expanded, setExpanded] = useState({});
    const [dragId, setDragId] = useState(null);
    const [dragOverId, setDragOverId] = useState(null);
    const [seoOpen, setSeoOpen] = useState(false);
    const [extraOpen, setExtraOpen] = useState(false);
    const [coverUploading, setCoverUploading] = useState(false);
    const [iconUploading, setIconUploading] = useState(false);
    const coverInputRef = useRef(null);
    const iconInputRef = useRef(null);

    const isDirty = useMemo(
        () => JSON.stringify(form) !== JSON.stringify(savedForm) || JSON.stringify(translations) !== JSON.stringify(savedTranslations),
        [form, savedForm, translations, savedTranslations]
    );

    const loadData = async () => {
        setLoading(true);
        try {
            const response = await api.get('/admin/pages');
            const rows = response.data?.data || [];
            setItems(rows);
            setExpanded((prev) => {
                if (Object.keys(prev).length) return prev;
                const next = {};
                rows.forEach((p) => {
                    if (!p.parent_id) next[p.id] = true;
                    if (p.parent_id) next[p.parent_id] = true;
                });
                return next;
            });
        } catch (error) {
            // interceptor toasts
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    useEffect(() => {
        if (!showSuccess) return undefined;
        const timer = window.setTimeout(() => setShowSuccess(false), 1500);
        return () => window.clearTimeout(timer);
    }, [showSuccess]);

    useEffect(() => {
        const onBeforeUnload = (e) => {
            if (!isDirty) return;
            e.preventDefault();
            e.returnValue = '';
        };
        window.addEventListener('beforeunload', onBeforeUnload);
        return () => window.removeEventListener('beforeunload', onBeforeUnload);
    }, [isDirty]);

    const childrenMap = useMemo(() => {
        const map = {};
        items.forEach((p) => {
            const key = p.parent_id || 0;
            map[key] = map[key] || [];
            map[key].push(p);
        });
        Object.values(map).forEach((arr) => arr.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id));
        return map;
    }, [items]);

    const pageById = useMemo(() => {
        const m = {};
        items.forEach((p) => { m[p.id] = p; });
        return m;
    }, [items]);

    const getPath = (pageId) => {
        const path = [];
        let cur = pageById[pageId];
        let guard = 0;
        while (cur && guard < 25) {
            path.unshift(cur);
            cur = cur.parent_id ? pageById[cur.parent_id] : null;
            guard += 1;
        }
        return path;
    };

    const descendantIds = (id) => {
        const out = new Set();
        const walk = (pid) => {
            (childrenMap[pid] || []).forEach((ch) => {
                out.add(ch.id);
                walk(ch.id);
            });
        };
        if (id) walk(id);
        return out;
    };

    const parentOptions = useMemo(() => {
        const exclude = form.id ? descendantIds(form.id) : new Set();
        if (form.id) exclude.add(form.id);
        const list = [];
        const walk = (nodes, depth) => {
            nodes.forEach((n) => {
                if (!exclude.has(n.id)) list.push({ id: n.id, title: n.title || n.slug, depth });
                walk(childrenMap[n.id] || [], depth + 1);
            });
        };
        walk(childrenMap[0] || [], 0);
        return list;
    }, [childrenMap, form.id]); // eslint-disable-line react-hooks/exhaustive-deps

    const visibleRoots = useMemo(() => {
        const q = search.trim().toLowerCase();
        const matches = (p) => {
            const statusOk = statusFilter === 'all' ? true : statusFilter === '1' ? Number(p.status) === 1 : Number(p.status) === 0;
            const textOk = !q || `${p.title || ''} ${p.slug || ''}`.toLowerCase().includes(q);
            return statusOk && textOk;
        };
        if (!q && statusFilter === 'all') return childrenMap[0] || [];
        const keep = new Set();
        items.forEach((p) => {
            if (!matches(p)) return;
            getPath(p.id).forEach((n) => keep.add(n.id));
        });
        const roots = (childrenMap[0] || []).filter((p) => keep.has(p.id));
        // if search found only children, still show their roots (already added). fallback: all matching roots/children as flat.
        if (roots.length || !q) return roots;
        return items.filter(matches).filter((p) => !p.parent_id || !keep.has(p.parent_id));
    }, [childrenMap, items, search, statusFilter, pageById]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        const q = search.trim();
        if (!q) return;
        setExpanded((prev) => {
            const next = { ...prev };
            items.forEach((p) => {
                if ((childrenMap[p.id] || []).length) next[p.id] = true;
            });
            return next;
        });
    }, [search, items, childrenMap]);

    const startNew = (parentId = '') => {
        setSeoOpen(false);
        setExtraOpen(false);
        setForm({ ...emptyForm, parent_id: parentId ? String(parentId) : '' });
        setSavedForm(emptyForm);
        setTranslations({});
        setSavedTranslations({});
        if (parentId) setExpanded((prev) => ({ ...prev, [parentId]: true }));
    };

    const loadIntoForm = (page) => {
        setSeoOpen(false);
        const extraRaw = page.extra_settings;
        const extraStr = !extraRaw ? '' : (typeof extraRaw === 'string' ? extraRaw : JSON.stringify(extraRaw, null, 2));
        setExtraOpen(Boolean(page.icon_code || page.icon_image || (extraStr && extraStr !== '{}' && extraStr !== 'null')));
        const loaded = {
            id: page.id,
            parent_id: page.parent_id ? String(page.parent_id) : '',
            slug: page.slug || '',
            cover_image: page.cover_image || '',
            icon_code: page.icon_code || '',
            icon_image: page.icon_image || '',
            extra_settings: extraStr === 'null' ? '' : extraStr,
            sort_order: page.sort_order ?? 0,
            show_in_menu: Boolean(page.show_in_menu),
            show_in_footer: Boolean(page.show_in_footer),
            is_indexed: page.is_indexed === undefined ? true : Boolean(page.is_indexed),
            status: Boolean(page.status),
            title: page.title || '',
            summary: page.summary || '',
            content: page.content || '',
            seo_title: page.seo_title || '',
            seo_description: page.seo_description || '',
            seo_keywords: page.seo_keywords || ''
        };
        const tr = page.translations && typeof page.translations === 'object' ? page.translations : {};
        setForm(loaded);
        setSavedForm(loaded);
        setTranslations(tr);
        setSavedTranslations(tr);
        getPath(page.id).slice(0, -1).forEach((a) => setExpanded((prev) => ({ ...prev, [a.id]: true })));
    };

    const getTr = (code, field) => (translations[code] && translations[code][field]) || '';
    const setTr = (code, field, value) => {
        setTranslations((prev) => ({ ...prev, [code]: { ...(prev[code] || {}), [field]: value } }));
    };

    const handleSave = async () => {
        const slug = (form.slug || '').trim() || slugify(form.title);
        if (!slug) {
            toast.error(t('pages.pagesModule.slugRequired'));
            return;
        }
        setSaving(true);
        try {
            const payload = {
                ...form,
                slug,
                parent_id: form.parent_id ? Number(form.parent_id) : null,
                status: form.status ? 1 : 0,
                show_in_menu: form.show_in_menu ? 1 : 0,
                show_in_footer: form.show_in_footer ? 1 : 0,
                is_indexed: form.is_indexed ? 1 : 0,
                translations
            };
            if (form.id) {
                await api.put(`/admin/pages/${form.id}`, payload);
            } else {
                await api.post('/admin/pages', payload);
            }
            setSavedForm(form);
            setSavedTranslations(translations);
            setShowSuccess(true);
            await loadData();
            if (!form.id) startNew();
        } catch (error) {
            // interceptor
        } finally {
            setSaving(false);
        }
    };

    const handleDiscard = () => {
        if (form.id) {
            const page = pageById[form.id];
            if (page) loadIntoForm(page);
        } else {
            startNew(form.parent_id || '');
        }
    };

    const handleDelete = async (page) => {
        const childCount = (childrenMap[page.id] || []).length;
        const ok = await confirm({
            title: page.title || page.slug || t('pages.pagesModule.delete'),
            message: childCount ? t('pages.pagesModule.deleteWithChildren', { count: childCount }) : t('pages.pagesModule.deleteConfirm'),
            confirmText: t('common.delete'),
            cancelText: t('common.cancel')
        });
        if (!ok) return;
        try {
            await api.delete(`/admin/pages/${page.id}`);
            if (form.id === page.id) startNew();
            toast.success(t('pages.pagesModule.deleted'));
            loadData();
        } catch (error) {
            // interceptor
        }
    };

    const handleCopy = async (page) => {
        try {
            await api.post(`/admin/pages/${page.id}/copy`);
            toast.success(t('pages.pagesModule.copied'));
            loadData();
        } catch (error) {
            // interceptor
        }
    };

    const openTrash = async () => {
        try {
            const res = await api.get('/admin/pages/trash');
            setTrashedPages(res.data?.data || []);
            setShowTrash(true);
        } catch (error) {
            // interceptor
        }
    };

    const handleRestore = async (page) => {
        try {
            await api.post(`/admin/pages/${page.id}/restore`);
            setTrashedPages((p) => p.filter((x) => x.id !== page.id));
            toast.success(t('pages.pagesModule.pageRestored'));
            loadData();
        } catch (error) {
            // interceptor
        }
    };

    const handlePurge = async (page) => {
        const ok = await confirm({ title: t('pages.pagesModule.purge'), message: t('pages.pagesModule.purgeConfirm'), confirmText: t('pages.pagesModule.purge'), cancelText: t('common.cancel') });
        if (!ok) return;
        try {
            await api.delete(`/admin/pages/${page.id}/purge`);
            setTrashedPages((p) => p.filter((x) => x.id !== page.id));
            toast.success(t('pages.pagesModule.purged'));
        } catch (error) {
            // interceptor
        }
    };

    const onDropReorder = async (targetId) => {
        if (!dragId || dragId === targetId) { setDragId(null); setDragOverId(null); return; }
        const dragged = pageById[dragId];
        const target = pageById[targetId];
        if (!dragged || !target || (dragged.parent_id || 0) !== (target.parent_id || 0)) {
            setDragId(null); setDragOverId(null);
            return;
        }
        const siblings = [...(childrenMap[dragged.parent_id || 0] || [])];
        const from = siblings.findIndex((s) => s.id === dragId);
        const to = siblings.findIndex((s) => s.id === targetId);
        if (from < 0 || to < 0) { setDragId(null); setDragOverId(null); return; }
        siblings.splice(to, 0, siblings.splice(from, 1)[0]);
        try {
            await api.put('/admin/pages/reorder', {
                items: siblings.map((s, i) => ({ id: s.id, sort_order: i, parent_id: s.parent_id || null }))
            });
            loadData();
        } catch (error) {
            // interceptor
        } finally {
            setDragId(null); setDragOverId(null);
        }
    };

    const exportCsv = () => {
        const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const rows = [['ID', 'Title', 'Slug', 'Parent', 'Status', 'Order']];
        const walk = (nodes, depth) => {
            nodes.forEach((n) => {
                rows.push([n.id, `${'  '.repeat(depth)}${n.title || ''}`, n.slug || '', n.parent_id || '', n.status ? '1' : '0', n.sort_order ?? 0]);
                walk(childrenMap[n.id] || [], depth + 1);
            });
        };
        walk(childrenMap[0] || [], 0);
        const blob = new Blob(['\uFEFF' + rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'pages.csv';
        a.click();
    };


    const uploadIcon = async (file) => {
        if (!file) return;
        setIconUploading(true);
        try {
            const fd = new FormData();
            fd.append('file', file);
            fd.append('folder', 'pages/icons');
            const token = localStorage.getItem('authToken');
            const res = await api.post('/admin/media/upload', fd, {
                headers: token ? { Authorization: "Bearer " + token, "Content-Type": "multipart/form-data" } : { "Content-Type": "multipart/form-data" },
                timeout: 0
            });
            const url = res.data?.data?.url;
            if (url) setForm((f) => ({ ...f, icon_image: url }));
            else toast.error(t('pages.pagesModule.uploadFailed') || 'Upload failed');
        } catch { toast.error(t('pages.pagesModule.uploadFailed') || 'Upload failed'); }
        finally { setIconUploading(false); if (iconInputRef.current) iconInputRef.current.value = ''; }
    };

    const uploadCover = async (file) => {
        if (!file) return;
        setCoverUploading(true);
        try {
            const fd = new FormData();
            fd.append('file', file);
            fd.append('folder', 'pages');
            const token = localStorage.getItem('authToken');
            const res = await api.post('/admin/media/upload', fd, {
                headers: token ? { Authorization: "Bearer " + token, "Content-Type": "multipart/form-data" } : { "Content-Type": "multipart/form-data" },
                timeout: 0
            });
            const url = res.data?.data?.url;
            if (url) setForm((f) => ({ ...f, cover_image: url }));
        } catch (e) {
            toast.error(t('pages.pagesModule.uploadFailed') || 'Yükleme başarısız');
        } finally {
            setCoverUploading(false);
            if (coverInputRef.current) coverInputRef.current.value = '';
        }
    };

    const quillModules = useMemo(() => ({
        toolbar: [
            [{ header: [1, 2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{ list: 'ordered' }, { list: 'bullet' }],
            [{ align: [] }],
            ['link', 'image'],
            ['clean']
        ]
    }), []);
    const renderTree = (nodes, depth = 0) => nodes.map((page) => {
        const children = childrenMap[page.id] || [];
        const hasChildren = children.length > 0;
        const isOpen = Boolean(expanded[page.id]);
        const isActive = form.id === page.id;
        const isRoot = !page.parent_id;
        return (
            <div key={page.id} className={`pm-branch${isRoot ? ' is-root' : ''}`}>
                <div
                    className={`pm-row${isActive ? ' active' : ''}${dragOverId === page.id ? ' drag-over' : ''}${dragId === page.id ? ' dragging' : ''}${hasChildren ? ' has-children' : ''}`}
                    style={{ paddingLeft: 10 + depth * 22 }}
                    onClick={() => loadIntoForm(page)}
                    draggable
                    onDragStart={() => setDragId(page.id)}
                    onDragOver={(e) => { e.preventDefault(); setDragOverId(page.id); }}
                    onDrop={(e) => { e.preventDefault(); onDropReorder(page.id); }}
                    onDragEnd={() => { setDragId(null); setDragOverId(null); }}
                >
                    <button
                        type="button"
                        className={`pm-toggle${hasChildren ? '' : ' leaf'}`}
                        onClick={(e) => { e.stopPropagation(); if (hasChildren) setExpanded((p) => ({ ...p, [page.id]: !p[page.id] })); }}
                        aria-label={hasChildren ? (isOpen ? t('pages.pagesModule.collapse') : t('pages.pagesModule.expand')) : undefined}
                    >
                        {hasChildren ? (isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />) : <span className="pm-leaf" />}
                    </button>
                    <span className={`pm-kind ${hasChildren ? 'folder' : 'file'}`}>
                        {hasChildren ? (isOpen ? <FolderOpen size={16} /> : <Folder size={16} />) : <FileText size={15} />}
                    </span>
                    <span className="pm-title" title={page.title || page.slug}>{page.title || page.slug}</span>
                    {!page.status && <span className="pm-badge draft">{t('pages.pagesModule.draft')}</span>}
                    {hasChildren && <span className="pm-badge count" title={t('pages.pagesModule.subPages')}>{children.length}</span>}
                    <span className="pm-actions">
                        <button type="button" className="pm-icon-btn" title={t('pages.pagesModule.addSubPage')} onClick={(e) => { e.stopPropagation(); startNew(page.id); }}><Plus size={14} /></button>
                        <button type="button" className="pm-icon-btn" title={t('pages.pagesModule.copy')} onClick={(e) => { e.stopPropagation(); handleCopy(page); }}><Copy size={14} /></button>
                        <button type="button" className="pm-icon-btn danger" title={t('pages.pagesModule.delete')} onClick={(e) => { e.stopPropagation(); handleDelete(page); }}><Trash2 size={14} /></button>
                    </span>
                </div>
                {hasChildren && isOpen && (
                    <div className="pm-children">
                        {renderTree(children, depth + 1)}
                    </div>
                )}
            </div>
        );
    });

    const currentPath = form.id ? getPath(form.id) : (form.parent_id ? getPath(Number(form.parent_id)) : []);
    const parentPage = form.parent_id ? pageById[Number(form.parent_id)] : null;
    const childCount = form.id ? (childrenMap[form.id] || []).length : 0;

    return (
        <div className="page pages-manager">
            <div className="pm-header">
                <div>
                    <h2 className="page-title" style={{ margin: 0 }}>{t('pages.pagesModule.title')}</h2>
                    <p className="pm-subtitle">{t('pages.pagesModule.structureHint')}</p>
                </div>
                <div className="pm-header-actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={openTrash}><Recycle size={14} /> {t('pages.pagesModule.trash')}</button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={exportCsv}><Download size={14} /> CSV</button>
                    <button type="button" className="btn btn-sm" onClick={() => startNew()}><Plus size={14} /> {t('pages.pagesModule.addPage')}</button>
                </div>
            </div>

            <div className="pm-layout">
                <aside className="card pm-sidebar">

                    <div className="pm-tools">
                        <div className="pm-search">
                            <Search size={14} />
                            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('pages.pagesModule.search')} />
                        </div>
                        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="pm-filter">
                            <option value="all">{t('pages.pagesModule.all')}</option>
                            <option value="1">{t('pages.pagesModule.active')}</option>
                            <option value="0">{t('pages.pagesModule.inactive')}</option>
                        </select>
                    </div>

                    <div className="pm-tree-head">
                        <Network size={14} /> {t('pages.pagesModule.siteStructure')}
                    </div>

                    <div className="pm-tree" role="tree">
                        {loading ? (
                            <div className="pm-empty-note">{t('common.loading')}</div>
                        ) : visibleRoots.length ? (
                            renderTree(visibleRoots, 0)
                        ) : (
                            <EmptyState title={t('pages.pagesModule.noPages')} description={t('pages.pagesModule.noPagesDesc')} />
                        )}
                    </div>
                </aside>

                <section className="card pm-editor">
                        <>
                            <div className="pm-editor-top">
                                <div className="pm-breadcrumbs" aria-label={t('pages.pagesModule.location')}>
                                    <span className="pm-crumb-root">{t('pages.pagesModule.rootLevel')}</span>
                                    {currentPath.map((p, i) => (
                                        <span key={p.id} className="pm-crumb-seg">
                                            <ChevronRight size={13} />
                                            <button type="button" className={`pm-crumb${i === currentPath.length - 1 && form.id ? ' current' : ''}`} onClick={() => loadIntoForm(p)}>{p.title || p.slug}</button>
                                        </span>
                                    ))}
                                    {!form.id && (
                                        <span className="pm-crumb-seg">
                                            <ChevronRight size={13} />
                                            <span className="pm-crumb current">{t('pages.pagesModule.newPage')}</span>
                                        </span>
                                    )}
                                </div>

                                <div className="pm-meta-row">
                                    <label className="pm-parent-select">
                                        <span><CornerDownRight size={14} /> {t('pages.pagesModule.location')}</span>
                                        <select value={form.parent_id} onChange={(e) => { const v = e.target.value; setForm((f) => ({ ...f, parent_id: v })); if (v) setExpanded((p) => ({ ...p, [Number(v)]: true })); }}>
                                            <option value="">{t('pages.pagesModule.noParentRoot')}</option>
                                            {parentOptions.map((o) => (
                                                <option key={o.id} value={o.id}>{`${'— '.repeat(o.depth)}${o.title}`}</option>
                                            ))}
                                        </select>
                                    </label>
                                    {parentPage && <span className="pm-pill"><CornerDownRight size={12} /> {t('pages.pagesModule.under')} <strong>{parentPage.title || parentPage.slug}</strong></span>}
                                    {childCount > 0 && <span className="pm-pill info"><Folder size={12} /> {childCount} {t('pages.pagesModule.subPages')}</span>}
                                    <span className={`pm-pill ${form.status ? 'ok' : 'muted'}`}>{form.status ? t('pages.pagesModule.published') : t('pages.pagesModule.draft')}</span>
                                </div>
                            </div>

                            <div className="pm-form">
                                <div className="pm-form-section">
                                    <h3 className="pm-section-title"><FileText size={15} /> {t('pages.pagesModule.sectionContent')}</h3>
                                    <label className="pm-field">
                                        <span>{t('pages.pagesModule.titleLabel')}</span>
                                        <input value={form.title} onChange={(e) => { const title = e.target.value; setForm((f) => ({ ...f, title, slug: f.id || f.slug ? f.slug : slugify(title) })); }} placeholder={t('pages.pagesModule.titleLabel')} />
                                    </label>
                                    <TranslationInputs getValue={(c) => getTr(c, 'title')} onChange={(c, v) => setTr(c, 'title', v)} />

                                    <div className="pm-grid-2">
                                        <label className="pm-field">
                                            <span>{t('pages.pagesModule.slug')}</span>
                                            <div className="pm-slug-row">
                                                <input value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} placeholder={slugify(form.title) || 'sayfa-adresi'} />
                                                <button type="button" className="btn btn-ghost btn-sm" title={t('pages.pagesModule.autoSlug')} onClick={() => setForm((f) => ({ ...f, slug: slugify(f.title) }))}><Link2 size={14} /></button>
                                            </div>
                                        </label>
                                        <label className="pm-field">
                                            <span>{t('pages.pagesModule.sortOrder')}</span>
                                            <input type="number" value={form.sort_order ?? 0} onChange={(e) => setForm((f) => ({ ...f, sort_order: Number(e.target.value) || 0 }))} />
                                        </label>
                                    </div>

                                    <label className="pm-field">
                                        <span>{t('pages.pagesModule.summary')}</span>
                                        <textarea value={form.summary} onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))} rows={2} placeholder={t('pages.pagesModule.summaryPh')} />
                                    </label>

                                    <div className="pm-field pm-richtext-field">
                                        <span>{t('pages.pagesModule.content')}</span>
                                        <div className="pm-quill-wrap">
                                            <ReactQuill theme="snow" modules={quillModules} value={form.content} onChange={(value) => setForm((f) => ({ ...f, content: value }))} placeholder={t('pages.pagesModule.content')} />
                                        </div>
                                    </div>
                                </div>

                                <div className="pm-form-section pm-collapsible">
                                    <button type="button" className="pm-section-toggle" onClick={() => setSeoOpen((v) => !v)} aria-expanded={seoOpen}>
                                        <span className="pm-section-title" style={{ margin: 0 }}><Globe size={15} /> {t('pages.pagesModule.sectionSeo')}</span>
                                        <span className="pm-section-toggle-right">
                                            <span className="pm-section-hint">{t('pages.pagesModule.sectionSeoClosed')}</span>
                                            {seoOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                        </span>
                                    </button>
                                    {seoOpen && (
                                        <div className="pm-collapsible-body">
                                            <label className="pm-field"><span>{t('pages.pagesModule.seoTitle')}</span><input value={form.seo_title} onChange={(e) => setForm((f) => ({ ...f, seo_title: e.target.value }))} /></label>
                                            <label className="pm-field"><span>{t('pages.pagesModule.seoDescription')}</span><textarea rows={2} value={form.seo_description} onChange={(e) => setForm((f) => ({ ...f, seo_description: e.target.value }))} /></label>
                                            <label className="pm-field"><span>{t('pages.pagesModule.seoKeywords')}</span><input value={form.seo_keywords} onChange={(e) => setForm((f) => ({ ...f, seo_keywords: e.target.value }))} placeholder="kelime, kelime" /></label>
                                        </div>
                                    )}
                                </div>

                                <div className="pm-form-section">
                                    <h3 className="pm-section-title"><ImageIcon size={15} /> {t('pages.pagesModule.sectionPublish')}</h3>

                                    <div className="pm-field">
                                        <span>{t('pages.pagesModule.coverImage')}</span>
                                        <input ref={coverInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => uploadCover(e.target.files?.[0])} />
                                        {form.cover_image ? (
                                            <div className="pm-cover-compact has-image">
                                                <img src={toAssetUrl(form.cover_image)} alt="" className="pm-cover-compact-thumb" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                                                <div className="pm-cover-compact-body">
                                                    <strong>{t('pages.pagesModule.coverImage')}</strong>
                                                    <span className="pm-cover-compact-path" title={form.cover_image}>{form.cover_image}</span>
                                                    <div className="pm-cover-compact-actions">
                                                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => coverInputRef.current?.click()} disabled={coverUploading}><Upload size={14} /> {coverUploading ? '...' : t('pages.pagesModule.changeCover')}</button>
                                                        <button type="button" className="btn btn-ghost btn-sm danger" onClick={() => setForm((f) => ({ ...f, cover_image: '' }))}><Trash2 size={14} /> {t('pages.pagesModule.removeImage')}</button>
                                                    </div>
                                                </div>
                                            </div>
                                        ) : (
                                            <button type="button" className="pm-cover-compact empty" onClick={() => coverInputRef.current?.click()} disabled={coverUploading}>
                                                <span className="pm-cover-compact-thumb ph"><ImageIcon size={20} /></span>
                                                <span className="pm-cover-compact-body">
                                                    <strong>{coverUploading ? '...' : t('pages.pagesModule.uploadCover')}</strong>
                                                    <span>{t('pages.pagesModule.coverDropHint')}</span>
                                                </span>
                                            </button>
                                        )}
                                        <details className="pm-cover-url-details">
                                            <summary><Link2 size={13} /> {t('pages.pagesModule.coverUrl')}</summary>
                                            <input className="pm-cover-url" value={form.cover_image} onChange={(e) => setForm((f) => ({ ...f, cover_image: e.target.value }))} placeholder="https://... veya /uploads/..." />
                                        </details>
                                    </div>

                                    <div className="pm-publish-block">
                                        <div className={`pm-publish-state ${form.status ? 'live' : 'draft'}`}>
                                            <span className="pm-publish-state-icon">{form.status ? <Eye size={16} /> : <EyeOff size={16} />}</span>
                                            <div>
                                                <strong>{form.status ? t('pages.pagesModule.publishStateLive') : t('pages.pagesModule.publishStateDraft')}</strong>
                                                <p>{form.status ? t('pages.pagesModule.publishSummaryLive') : t('pages.pagesModule.publishSummaryDraft')}</p>
                                            </div>
                                        </div>
                                        <div className="pm-switch-grid" role="group" aria-label={t('pages.pagesModule.publishVisibility')}>
                                            {[{
                                                key:'status', checked:form.status, onChange:(v)=>setForm(f=>({...f,status:v})),
                                                icon: form.status ? <Eye size={16}/> : <EyeOff size={16}/>,
                                                label:t('pages.pagesModule.statusActive'), desc:t('pages.pagesModule.statusActiveDesc'), accent:true
                                            },{
                                                key:'show_in_menu', checked:form.show_in_menu, onChange:(v)=>setForm(f=>({...f,show_in_menu:v})),
                                                icon:<Menu size={16}/>, label:t('pages.pagesModule.showInMenu'), desc:t('pages.pagesModule.showInMenuDesc')
                                            },{
                                                key:'show_in_footer', checked:form.show_in_footer, onChange:(v)=>setForm(f=>({...f,show_in_footer:v})),
                                                icon:<PanelBottom size={16}/>, label:t('pages.pagesModule.submenuAdd'), desc:t('pages.pagesModule.submenuAddDesc')
                                            },{
                                                key:'is_indexed', checked:form.is_indexed, onChange:(v)=>setForm(f=>({...f,is_indexed:v})),
                                                icon:<SearchCode size={16}/>, label:t('pages.pagesModule.isIndexed'), desc:t('pages.pagesModule.isIndexedDesc')
                                            }].map((opt)=>(
                                                <label key={opt.key} className={`pm-switch-card ${opt.checked ? 'on' : ''} ${opt.accent ? 'accent' : ''}`}>
                                                    <input type="checkbox" checked={opt.checked} onChange={(e)=>opt.onChange(e.target.checked)} />
                                                    <span className="pm-switch-card-icon">{opt.icon}</span>
                                                    <span className="pm-switch-card-text">
                                                        <strong>{opt.label}</strong>
                                                        <span>{opt.desc}</span>
                                                    </span>
                                                    <span className="pm-switch-ui" aria-hidden="true"><span /></span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="pm-form-section pm-collapsible">
                                    <button type="button" className="pm-section-toggle" onClick={() => setExtraOpen((v) => !v)} aria-expanded={extraOpen}>
                                        <span className="pm-section-title" style={{ margin: 0 }}><Network size={15} /> {t('pages.pagesModule.extraSettings')}</span>
                                        <span className="pm-section-toggle-right">
                                            <span className="pm-section-hint">{t('pages.pagesModule.extraSettingsHint')}</span>
                                            {extraOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                        </span>
                                    </button>
                                    {extraOpen && (
                                        <div className="pm-collapsible-body">
                                            <div className="pm-form-grid">
                                                <label className="pm-field">
                                                    <span>{t('pages.pagesModule.iconCode')}</span>
                                                    <input value={form.icon_code} onChange={(e) => setForm((f) => ({ ...f, icon_code: e.target.value }))} placeholder={t('pages.pagesModule.iconCodePh')} />
                                                </label>
                                                <label className="pm-field">
                                                    <span>{t('pages.pagesModule.iconImage')}</span>
                                                    <input ref={iconInputRef} type="file" accept="image/*,.svg" style={{ display: 'none' }} onChange={(e) => uploadIcon(e.target.files?.[0])} />
                                                    <div className="pm-icon-image-row">
                                                        {form.icon_image ? <img src={toAssetUrl(form.icon_image)} alt="" className="pm-icon-preview" /> : <span className="pm-icon-preview empty"><ImageIcon size={16} /></span>}
                                                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => iconInputRef.current?.click()} disabled={iconUploading}><Upload size={14} /> {iconUploading ? '...' : (form.icon_image ? t('pages.pagesModule.iconImageChange') : t('pages.pagesModule.iconImageUpload'))}</button>
                                                        {form.icon_image && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm((f) => ({ ...f, icon_image: '' }))}><X size={14} /></button>}
                                                    </div>
                                                    <input className="pm-cover-url" value={form.icon_image} onChange={(e) => setForm((f) => ({ ...f, icon_image: e.target.value }))} placeholder={t('pages.pagesModule.coverUrl')} />
                                                </label>
                                            </div>
                                            {(form.icon_code || form.icon_image) && (
                                                <div className="pm-icon-live-preview">
                                                    <span>{t('pages.pagesModule.iconPreview')}:</span>
                                                    {form.icon_image && <img src={toAssetUrl(form.icon_image)} alt="" />}
                                                    {form.icon_code && <code>{form.icon_code}</code>}
                                                </div>
                                            )}
                                            <label className="pm-field">
                                                <span>{'JSON / Ek veri'}</span>
                                                <textarea rows={3} value={form.extra_settings} onChange={(e) => setForm((f) => ({ ...f, extra_settings: e.target.value }))} placeholder='{"css_class":"my-page","note":"..."}' style={{ fontFamily: 'monospace', fontSize: 12 }} />
                                            </label>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </>
                </section>
            </div>

            <FloatingSaveBar
                    visible={isDirty}
                    saving={saving}
                    onSave={handleSave}
                    onDiscard={handleDiscard}
                    message={t('common.unsavedChanges')}
                />
            <SaveSuccessModal visible={showSuccess} title={t('pages.pagesModule.saved')} />
            <TrashModal
                visible={showTrash}
                title={t('pages.pagesModule.trashTitle')}
                items={trashedPages}
                getPrimary={(i) => i.title || i.slug || `#${i.id}`}
                getSecondary={(i) => i.slug || ''}
                onClose={() => setShowTrash(false)}
                onRestore={handleRestore}
                onPurge={handlePurge}
            />
        </div>
    );
};

export default PagesPage;
