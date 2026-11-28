import { useEffect, useMemo, useRef, useState, Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { Plus, Search, Copy, Trash2, Users, Shield, CheckCheck, Ban, Download, Upload, ListChecks, MoreVertical, ChevronDown, Pencil, Wand2, Lock, Undo2, RefreshCw, BarChart3, Save, SquarePen, Trash, ChevronsUpDown, Eraser, Info, Check, Gauge, Layers, Eye, Feather } from 'lucide-react';
import api from '../services/api';
import EmptyState from '../components/EmptyState';
import { useConfirm } from '../components/ConfirmModal';

const GATE_ACTION = 'can_view';

const ACTION_META = {
    can_view: {
        key: 'can_view',
        labelKey: 'can_view',
        icon: <Eye size={13} />,
        color: '#6366f1',
        bg: 'rgba(99, 102, 241, 0.12)',
        descKey: 'actionViewDesc',
        weight: 20
    },
    can_add: {
        key: 'can_add',
        labelKey: 'can_add',
        icon: <Plus size={13} />,
        color: '#10b981',
        bg: 'rgba(16, 185, 129, 0.12)',
        descKey: 'actionAddDesc',
        weight: 30
    },
    can_edit: {
        key: 'can_edit',
        labelKey: 'can_edit',
        icon: <SquarePen size={13} />,
        color: '#f59e0b',
        bg: 'rgba(245, 158, 11, 0.14)',
        descKey: 'actionEditDesc',
        weight: 45
    },
    can_delete: {
        key: 'can_delete',
        labelKey: 'can_delete',
        icon: <Trash size={13} />,
        color: '#ef4444',
        bg: 'rgba(239, 68, 68, 0.12)',
        descKey: 'actionDeleteDesc',
        weight: 25
    }
};

const actions = Object.keys(ACTION_META);

const actionMeta = (action) => ACTION_META[action] || { key: action, labelKey: action, icon: null, color: '#64748b', bg: 'transparent', descKey: null, weight: 0 };

const MODULE_GROUPS = [
    { key: 'dashboard', modules: ['dashboard'] },
    { key: 'settings', modules: ['settings'] },
    { key: 'institution', modules: ['invoice', 'branches', 'departments', 'bankAccounts'] },
    { key: 'photos', modules: ['sliders', 'gallery'] },
    { key: 'forms', modules: ['forms'] },
    { key: 'superadmin', modules: ['systemSettings', 'activityLogs'] },
    { key: 'roles', modules: ['roles'] },
    { key: 'mailSignature', modules: ['mailSignature'] },
    {
        key: 'contentModules',
        modules: ['emlak', 'projects', 'partners', 'faqs', 'blogs', 'team', 'cookiePolicy', 'googleTranslate', 'instagramFeed', 'facebookFeed']
    }
];

const isCollapsibleGroup = (group) => group.modules.length > 1;

const MODULES = MODULE_GROUPS.flatMap((group) => group.modules);

const groupOf = (module) => MODULE_GROUPS.find((group) => group.modules.includes(module))?.key;

const ACTION_DEFS = {
    dashboard: ['can_view'],
    settings: ['can_view', 'can_edit'],
    pages: ['can_view', 'can_add', 'can_edit', 'can_delete', 'can_publish', 'can_sort'],
    sliders: ['can_view', 'can_add', 'can_edit', 'can_delete', 'can_sort'],
    gallery: ['can_view', 'can_add', 'can_edit', 'can_delete', 'can_publish', 'can_sort'],
    forms: ['can_view', 'can_add', 'can_edit', 'can_delete'],
    branches: ['can_view', 'can_add', 'can_edit', 'can_delete'],
    departments: ['can_view', 'can_add', 'can_edit', 'can_delete'],
    bankAccounts: ['can_view', 'can_add', 'can_edit', 'can_delete'],
    invoice: ['can_view', 'can_edit'],
    roles: ['can_view', 'can_add', 'can_edit', 'can_delete'],
    activityLogs: ['can_view', 'can_export'],
    systemSettings: ['can_view', 'can_edit'],
    mailSignature: ['can_view', 'can_edit'],
    emlak: ['can_view', 'can_add', 'can_edit', 'can_delete', 'can_sort'],
    projects: ['can_view', 'can_add', 'can_edit', 'can_delete', 'can_sort'],
    partners: ['can_view', 'can_add', 'can_edit', 'can_delete', 'can_sort'],
    faqs: ['can_view', 'can_add', 'can_edit', 'can_delete', 'can_sort'],
    blogs: ['can_view', 'can_add', 'can_edit', 'can_delete', 'can_sort'],
    team: ['can_view', 'can_add', 'can_edit', 'can_delete', 'can_sort'],
    cookiePolicy: ['can_view', 'can_edit'],
    googleTranslate: ['can_view', 'can_edit'],
    instagramFeed: ['can_view', 'can_edit'],
    facebookFeed: ['can_view', 'can_edit']
};

const actionsFor = (module) => ACTION_DEFS[module] || actions;

const PRESETS = {
    admin: actions,
    editor: ['can_view', 'can_add', 'can_edit'],
    contributor: ['can_view', 'can_add'],
    viewer: ['can_view']
};

const PRESET_ORDER = ['admin', 'editor', 'contributor', 'viewer'];

const buildPermissions = (preset = []) => MODULES.map((module) => {
    const enabled = actionsFor(module).filter((action) => preset.includes(action));
    return { module, can_view: true, ...Object.fromEntries(actions.map((action) => [action, enabled.includes(action)])) };
});

const normalizePermissions = (permissions = []) => MODULES.map((module) => {
    const existing = permissions.find((item) => item.module === module) || {};
    const applicable = actionsFor(module);
    return { module, can_view: true, ...Object.fromEntries(actions.map((action) => [action, applicable.includes(action) && Boolean(existing[action])])) };
});

const roleColor = (name = '') => {
    let hash = 0;
    for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) % 360;
    return `hsl(${hash} 68% 42%)`;
};

const roleInitials = (name = '') => {
    const parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'R';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
};

const totalPossibleActions = MODULES.reduce((sum, module) => sum + actions.filter((action) => actionsFor(module).includes(action)).length, 0);

const countEnabled = (permission = {}) => actions.filter((action) => Boolean(permission[action])).length;
const actionWeightSum = (permission = {}) => actions.reduce((sum, action) => sum + (Boolean(permission[action]) ? actionMeta(action).weight : 0), 0);
const totalWeight = MODULES.reduce((acc, module) => acc + actions.filter((action) => actionsFor(module).includes(action)).reduce((w, action) => w + actionMeta(action).weight, 0), 0);
const enabledModules = (role) => (role.permissions || []).filter((permission) => countEnabled(permission) > 0).length;
const coverageOf = (role) => {
    if (!role?.permissions) return 0;
    const enabled = role.permissions.reduce((sum, permission) => sum + countEnabled(permission), 0);
    return Math.min(100, Math.round((enabled / totalPossibleActions) * 100));
};
const weightedCoverage = (role) => {
    if (!role?.permissions || !totalWeight) return 0;
    const enabled = role.permissions.reduce((sum, permission) => sum + actionWeightSum(permission), 0);
    return Math.min(100, Math.round((enabled / totalWeight) * 100));
};

const TriCheck = ({ value, onChange, title }) => {
    const ref = useRef(null);
    useEffect(() => {
        if (ref.current) ref.current.indeterminate = value === null;
    }, [value]);
    return <input ref={ref} type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} title={title} style={{ cursor: 'pointer' }} />;
};

const Dropdown = ({ trigger, children, menuClassName }) => {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    useEffect(() => {
        if (!open) return undefined;
        const handler = (event) => {
            if (ref.current && !ref.current.contains(event.target)) setOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [open]);
    return (
        <div className="role-dropdown" ref={ref}>
            <span className="role-dropdown-trigger" onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}>{trigger}</span>
            {open && (
                <div className={`role-dropdown-menu${menuClassName ? ` ${menuClassName}` : ''}`} onClick={(e) => { e.stopPropagation(); setOpen(false); }}>
                    {children}
                </div>
            )}
        </div>
    );
};

const RolesPage = () => {
    const { t } = useTranslation();
    const { confirm } = useConfirm();
    const [roles, setRoles] = useState([]);
    const [selectedRole, setSelectedRole] = useState(null);
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState('default');
    const [tab, setTab] = useState('edit');
    const [matrix, setMatrix] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [importBusy, setImportBusy] = useState(false);
    const [moduleSearch, setModuleSearch] = useState('');
    const [onlyGranted, setOnlyGranted] = useState(false);
    const [matrixSearch, setMatrixSearch] = useState('');
    const [collapsed, setCollapsed] = useState(() => Object.fromEntries(MODULE_GROUPS.map((group) => [group.key, false])));
    const [snapshot, setSnapshot] = useState(null);
    const [showLegend, setShowLegend] = useState(false);
    const fileInputRef = useRef(null);

    const groupKeyShown = (groupKey) => {
        if (!selectedRole) return true;
        const query = moduleSearch.trim().toLowerCase();
        return selectedRole.permissions.some((permission) => {
            if (groupOf(permission.module) !== groupKey) return false;
            const label = t(`permissions.modules.${permission.module}`).toLowerCase();
            const matchesQuery = !query || label.includes(query);
            const matchesGranted = !onlyGranted || actionsFor(permission.module).some((action) => permission[action]);
            return matchesQuery && matchesGranted;
        });
    };

    const allGroupsVisible = (() => {
        const collapsible = MODULE_GROUPS.filter((group) => isCollapsibleGroup(group) && selectedRole && groupKeyShown(group.key));
        if (collapsible.length === 0) return true;
        return collapsible.every((group) => !collapsed[group.key]);
    })();

    const toggleAllGroups = () => {
        const expand = !allGroupsVisible;
        setCollapsed((prev) => {
            const next = { ...prev };
            for (const group of MODULE_GROUPS) {
                if (isCollapsibleGroup(group)) next[group.key] = !expand;
            }
            return next;
        });
    };

    const loadData = async () => {
        setLoading(true);
        try {
            const response = await api.get('/admin/roles');
            setRoles(response.data.data || []);
        } catch (error) {
            toast.error(t('pages.roles.loadFailed'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    useEffect(() => {
        if (tab !== 'matrix') return;
        setMatrix(null);
        api.get('/admin/roles/matrix')
            .then((response) => setMatrix(response.data.data || []))
            .catch(() => setMatrix([]));
    }, [tab]);

    const isSystemSelected = Boolean(selectedRole?.is_system);
    const dirty = useMemo(() => {
        if (!selectedRole || !snapshot) return false;
        return JSON.stringify(selectedRole) !== snapshot;
    }, [selectedRole, snapshot]);

    useEffect(() => {
        const handler = (event) => {
            if (!dirty) return;
            event.preventDefault();
            event.returnValue = '';
        };
        window.addEventListener('beforeunload', handler);
        return () => window.removeEventListener('beforeunload', handler);
    }, [dirty]);

    const stats = useMemo(() => {
        const systemRoles = roles.filter((role) => role.is_system).length;
        const linkedUsers = roles.reduce((sum, role) => sum + (role.user_count || 0), 0);
        const avgCoverage = roles.length ? Math.round(roles.reduce((sum, role) => sum + coverageOf(role), 0) / roles.length) : 0;
        const avgWeighted = roles.length ? Math.round(roles.reduce((sum, role) => sum + weightedCoverage(role), 0) / roles.length) : 0;
        const grantedTotal = roles.reduce((sum, role) => sum + (role.permissions || []).reduce((s, p) => s + countEnabled(p), 0), 0);
        return { total: roles.length, systemRoles, linkedUsers, avgCoverage, avgWeighted, grantedTotal };
    }, [roles]);

    const filteredRoles = useMemo(() => {
        const query = search.trim().toLowerCase();
        return query ? roles.filter((role) => `${role.name} ${role.description || ''}`.toLowerCase().includes(query)) : roles;
    }, [roles, search]);

    const sortedRoles = useMemo(() => {
        const list = [...filteredRoles];
        if (sortBy === 'name') return list.sort((a, b) => a.name.localeCompare(b.name, 'tr'));
        if (sortBy === 'users') return list.sort((a, b) => (b.user_count || 0) - (a.user_count || 0));
        if (sortBy === 'coverage') return list.sort((a, b) => coverageOf(b) - coverageOf(a));
        return list;
    }, [filteredRoles, sortBy]);

    const startEdit = (role) => {
        setTab('edit');
        const normalized = { ...role, permissions: normalizePermissions(role.permissions) };
        setSelectedRole(normalized);
        setSnapshot(JSON.stringify(normalized));
    };

    const startNew = () => {
        setTab('edit');
        const blank = { name: '', description: '', permissions: buildPermissions() };
        setSelectedRole(blank);
        setSnapshot(JSON.stringify(blank));
    };

    const undoChanges = () => {
        if (!snapshot) return;
        setSelectedRole(JSON.parse(snapshot));
        toast.info(t('pages.roles.changeReverted'));
    };

    const mutatePermissions = (updater) => {
        setSelectedRole((prev) => {
            const next = updater(prev);
            if (isSystemSelected && next?.permissions) {
                return { ...next, permissions: next.permissions.map((permission) => ({ ...permission, can_view: true })) };
            }
            return next;
        });
    };

    const updatePermission = (moduleName, action, value) => {
        if (!actionsFor(moduleName).includes(action)) return;
        if (action === 'can_view' && value === false && isSystemSelected) {
            toast.error(t('pages.roles.systemRoleLocked'));
            return;
        }
        mutatePermissions((prev) => ({
            ...prev,
            permissions: prev.permissions.map((permission) => {
                if (permission.module !== moduleName) return permission;
                if (action === 'can_view' && value === false) {
                    return { module: moduleName, ...Object.fromEntries(actions.map((a) => [a, false])) };
                }
                if (value === true && !permission.can_view) {
                    return { module: moduleName, can_view: true, ...permission, [action]: true };
                }
                return { ...permission, [action]: value };
            })
        }));
    };

    const setRow = (moduleName, value) => {
        if (value === false && isSystemSelected) {
            toast.error(t('pages.roles.systemRoleLocked'));
            return;
        }
        const allowed = actionsFor(moduleName);
        mutatePermissions((prev) => ({
            ...prev,
            permissions: prev.permissions.map((permission) => permission.module === moduleName
                ? { module: moduleName, can_view: true, ...Object.fromEntries(actions.map((action) => [action, value && allowed.includes(action)])) }
                : permission)
        }));
    };

    const setGroup = (groupKey, value) => {
        if (value === false && isSystemSelected) {
            toast.error(t('pages.roles.systemRoleLocked'));
            return;
        }
        mutatePermissions((prev) => ({
            ...prev,
            permissions: prev.permissions.map((permission) => {
                if (groupOf(permission.module) !== groupKey) return permission;
                return { module: permission.module, can_view: true, ...Object.fromEntries(actions.map((action) => [action, value && actionsFor(permission.module).includes(action)])) };
            })
        }));
    };

    const setColumn = (action, value) => {
        if (action === 'can_view' && !value && isSystemSelected) {
            toast.error(t('pages.roles.systemRoleLocked'));
            return;
        }
        mutatePermissions((prev) => ({
            ...prev,
            permissions: prev.permissions.map((permission) => {
                const next = { ...permission };
                if (action === 'can_view') {
                    if (value) next.can_view = true;
                    else return { module: permission.module, ...Object.fromEntries(actions.map((a) => [a, false])) };
                    return next;
                }
                if (!actionsFor(permission.module).includes(action)) return permission;
                next[action] = value;
                if (value) next.can_view = true;
                return next;
            })
        }));
    };

    const applyPreset = (preset) => {
        if (preset === '' && isSystemSelected) {
            toast.error(t('pages.roles.systemRoleLocked'));
            return;
        }
        mutatePermissions((prev) => ({ ...prev, permissions: buildPermissions(PRESETS[preset] || []) }));
    };

    const applyGroupAll = () => {
        mutatePermissions((prev) => ({ ...prev, permissions: buildPermissions(actions) }));
    };

    const exportMatrix = () => {
        const header = ['Modül', ...(matrix || []).map((role) => role.name)];
        const rows = MODULES.map((module) => [
            t(`permissions.modules.${module}`),
            ...(matrix || []).map((role) => {
                const permission = role.permissions?.find((item) => item.module === module);
                return actions.filter((action) => permission && permission[action]).map((action) => t(`permissions.actions.${action.replace('can_', '')}`)).join('+') || '—';
            })
        ]);
        const escape = (cell) => `"${String(cell).replace(/"/g, '""')}"`;
        const csv = [header, ...rows].map((row) => row.map(escape).join(';')).join('\r\n');
        const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'yetki-matrisi.csv';
        link.click();
        URL.revokeObjectURL(url);
    };

    const exportRolesJson = () => {
        const data = roles.map((role) => ({
            name: role.name,
            description: role.description || '',
            is_system: Boolean(role.is_system),
            permissions: normalizePermissions(role.permissions)
        }));
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'roller-yetkiler.json';
        link.click();
        URL.revokeObjectURL(url);
    };

    const importRolesJson = async (file) => {
        setImportBusy(true);
        try {
            const parsed = JSON.parse(await file.text());
            if (!Array.isArray(parsed)) throw new Error('invalid-format');
            let created = 0;
            let skipped = 0;
            const existingNames = new Set(roles.map((role) => role.name));
            for (const item of parsed) {
                if (!item || typeof item.name !== 'string' || !String(item.name).trim()) {
                    skipped += 1;
                    continue;
                }
                if (item.is_system) {
                    skipped += 1;
                    continue;
                }
                if (existingNames.has(item.name)) {
                    skipped += 1;
                    continue;
                }
                await api.post('/admin/roles', {
                    name: item.name.trim(),
                    description: item.description || '',
                    permissions: normalizePermissions(item.permissions)
                });
                created += 1;
                existingNames.add(item.name);
            }
            toast.success(t('pages.roles.importDone', { count: created, skipped }));
            loadData();
        } catch (error) {
            toast.error(t('pages.roles.importFailed'));
        } finally {
            setImportBusy(false);
        }
    };

    const removeRole = async () => {
        if (!selectedRole?.id) return;
        if (isSystemSelected) {
            toast.error(t('pages.roles.systemRoleLocked'));
            return;
        }
        const confirmed = await confirm({
            title: t('pages.roles.roles'),
            message: t('pages.roles.deleteConfirm'),
            confirmText: t('pages.roles.delete'),
            cancelText: t('common.cancel')
        });
        if (!confirmed) return;
        try {
            await api.delete(`/admin/roles/${selectedRole.id}`);
            toast.success(t('pages.roles.deleted'));
            setSelectedRole(null);
            loadData();
        } catch (error) {
            toast.error(error?.response?.data?.message || t('pages.roles.deleteFailed'));
        }
    };

    const saveRole = async () => {
        if (!selectedRole) return;
        if (!String(selectedRole.name || '').trim()) {
            toast.error(t('pages.roles.requiredName'));
            return;
        }
        setSaving(true);
        try {
            const payload = {
                name: selectedRole.name.trim(),
                description: selectedRole.description || '',
                permissions: selectedRole.permissions
            };
            if (selectedRole.id) await api.put(`/admin/roles/${selectedRole.id}`, payload);
            else await api.post('/admin/roles', payload);
            toast.success(t('pages.roles.saved'));
            setSelectedRole(null);
            setSnapshot(null);
            loadData();
        } catch (error) {
            toast.error(error?.response?.data?.message || t('pages.roles.saveFailed'));
        } finally {
            setSaving(false);
        }
    };

    const roleModules = (role) => (role.permissions || []).filter((permission) => countEnabled(permission) > 0).map((permission) => permission.module);
    const toggleGroup = (key) => {
        const group = MODULE_GROUPS.find((g) => g.key === key);
        if (!group || !isCollapsibleGroup(group)) return;
        setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    return (
        <div className="page">
            <div className="role-hero">
                <div className="role-hero-icon"><Shield size={22} /></div>
                <div className="role-hero-text">
                    <h2 className="page-title">{t('pages.roles.title')}</h2>
                    <p className="page-header-desc">{t('pages.roles.heroDesc')}</p>
                </div>
                <div className="role-hero-chips">
                    <span className="role-hero-chip"><Layers size={13} /> {t('pages.roles.roleCount', { count: roles.length })}</span>
                    {stats.grantedTotal > 0 && <span className="role-hero-chip"><Check size={13} /> {stats.grantedTotal} {t('pages.roles.grantedActions')}</span>}
                    {stats.linkedUsers > 0 && <span className="role-hero-chip"><Users size={13} /> {stats.linkedUsers} {t('pages.roles.linkedUsers')}</span>}
                </div>
            </div>

            <div className="role-stats">
                <div className="role-stat">
                    <span className="role-stat-value">{stats.total}</span>
                    <span className="role-stat-label"><Shield size={11} /> {t('pages.roles.totalRoles')}</span>
                </div>
                <div className="role-stat">
                    <span className="role-stat-value">{stats.systemRoles}</span>
                    <span className="role-stat-label"><Lock size={11} /> {t('pages.roles.systemRoles')}</span>
                </div>
                {stats.linkedUsers > 0 && (
                    <div className="role-stat">
                        <span className="role-stat-value">{stats.linkedUsers}</span>
                        <span className="role-stat-label"><Users size={11} /> {t('pages.roles.linkedUsers')}</span>
                    </div>
                )}
                {stats.avgCoverage > 0 && (
                    <div className="role-stat">
                        <span className="role-stat-value">%{stats.avgCoverage}</span>
                        <span className="role-stat-label"><BarChart3 size={11} /> {t('pages.roles.avgCoverage')}</span>
                        <span className="role-stat-bar"><span className="role-stat-bar-fill" style={{ width: `${stats.avgCoverage}%` }} /></span>
                    </div>
                )}
                {stats.avgWeighted > 0 && (
                    <div className="role-stat">
                        <span className="role-stat-value">%{stats.avgWeighted}</span>
                        <span className="role-stat-label"><Gauge size={11} /> {t('pages.roles.weightedCoverage')}</span>
                        <span className="role-stat-bar"><span className="role-stat-bar-fill" style={{ width: `${stats.avgWeighted}%`, background: 'linear-gradient(90deg,#f59e0b,#ef4444)' }} /></span>
                    </div>
                )}
            </div>

            <div className="page-grid">
                <div className="card col-12 col-lg-4">
                    <div className="sig-editor-section" style={{ marginBottom: 12 }}>
                        <div className="role-list-head">
                            <div>
                                <label className="sig-editor-label">{t('pages.roles.roles')}</label>
                                <span className="role-list-count">{t('pages.roles.roleCount', { count: roles.length })}</span>
                            </div>
                            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                <input ref={fileInputRef} type="file" accept="application/json,.json" style={{ display: 'none' }}
                                    onChange={(event) => {
                                        const file = event.target.files?.[0];
                                        if (file) importRolesJson(file);
                                        event.target.value = '';
                                    }} />
                                <button type="button" className="btn btn-sm" onClick={exportRolesJson} title={t('pages.roles.exportJson')} disabled={roles.length === 0}>
                                    <Download size={13} /> {t('pages.roles.exportJson')}
                                </button>
                                <button type="button" className="btn btn-sm" onClick={() => fileInputRef.current?.click()} title={t('pages.roles.importJson')} disabled={importBusy}>
                                    <Upload size={13} /> {t('pages.roles.importJson')}
                                </button>
                            </div>
                        </div>
                        <div className="sig-editor-row">
                            <div style={{ position: 'relative', width: '100%' }}>
                                <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
                                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('pages.roles.searchPlaceholder')} style={{ paddingLeft: 30, width: '100%' }} />
                            </div>
                        </div>
                        <div className="role-sort-row">
                            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="role-sort-select" disabled={roles.length === 0}>
                                <option value="default">{t('pages.roles.sortDefault')}</option>
                                <option value="name">{t('pages.roles.sortName')}</option>
                                <option value="users">{t('pages.roles.sortUsers')}</option>
                                <option value="coverage">{t('pages.roles.sortCoverage')}</option>
                            </select>
                            <button type="button" className="btn btn-sm" onClick={startNew}>
                                <Plus size={14} /> {t('pages.roles.newRole')}
                            </button>
                        </div>
                    </div>
                    <div style={{ display: 'grid', gap: 10, maxHeight: 560, overflowY: 'auto' }}>
                        {loading ? (
                            <p>{t('common.loading')}</p>
                        ) : sortedRoles.length === 0 ? (
                            <EmptyState title={t('common.emptyTitle')} description={t('common.emptyDescription')} />
                        ) : (
                            sortedRoles.map((role) => {
                                const cov = coverageOf(role);
                                const wcov = weightedCoverage(role);
                                const modules = roleModules(role);
                                return (
                                    <div key={role.id} className={`role-item${selectedRole?.id === role.id ? ' active' : ''}`} onClick={() => startEdit(role)}>
                                        <div className="role-item-head">
                                            <span className="role-avatar" style={{ background: `linear-gradient(135deg, ${roleColor(role.name)}, ${roleColor(role.name + '2')})` }}>{roleInitials(role.name)}</span>
                                            <strong className="role-item-name">
                                                {role.name}
                                                {role.is_system && <Lock size={12} style={{ verticalAlign: '-1px', marginLeft: 5, color: '#f59e0b' }} />}
                                            </strong>
                                            {cov > 0 && <span className="role-item-count" title={`${t('pages.roles.weightedCoverage')}: %${wcov}`}>%{cov}</span>}
                                            <Dropdown
                                                trigger={<button type="button" className="role-menu-trigger" aria-label={t('pages.roles.editTab')}><MoreVertical size={16} /></button>}
                                                menuClassName="role-dropdown-menu--right"
                                            >
                                                <button type="button" className="role-menu-item" onClick={() => startEdit(role)}><Pencil size={14} /> {t('pages.roles.editTab')}</button>
                                                <button type="button" className="role-menu-item" onClick={() => startEdit({ ...role, id: undefined, is_system: false, name: `${role.name}${t('pages.roles.copySuffix')}` })}><Copy size={14} /> {t('pages.roles.duplicate')}</button>
                                                <div className="role-menu-sep" />
                                                {!role.is_system && (
                                                    <button type="button" className="role-menu-item role-menu-item--danger" onClick={async () => {
                                                        const confirmed = await confirm({
                                                            title: role.name,
                                                            message: t('pages.roles.deleteConfirm'),
                                                            confirmText: t('pages.roles.delete'),
                                                            cancelText: t('common.cancel')
                                                        });
                                                        if (!confirmed) return;
                                                        await api.delete(`/admin/roles/${role.id}`);
                                                        toast.success(t('pages.roles.deleted'));
                                                        if (selectedRole?.id === role.id) setSelectedRole(null);
                                                        loadData();
                                                    }}>
                                                        <Trash2 size={14} /> {t('pages.roles.delete')}
                                                    </button>
                                                )}
                                            </Dropdown>
                                        </div>
                                        <div className="role-item-bar" title={`${t('pages.roles.weightedCoverage')}: %${wcov}`}>
                                            <span className="role-item-bar-fill" style={{ width: `${cov}%` }} />
                                        </div>
                                        <div className="role-item-meta">
                                            {role.user_count > 0 && <span title={t('pages.roles.linkedUsers')}><Users size={11} /> {role.user_count}</span>}
                                            {enabledModules(role) > 0 && <span title={t('pages.roles.modulesShort')}><ListChecks size={11} /> {enabledModules(role)} {t('pages.roles.modulesShort')}</span>}
                                            <span className={role.is_system ? 'role-meta-system' : ''}>{role.is_system ? t('pages.roles.systemRole') : ''}</span>
                                        </div>
                                        {role.description && <p className="role-item-desc">{role.description}</p>}
                                        {modules.length > 0 && (
                                            <div className="role-dot-strip" title={modules.map((module) => t(`permissions.modules.${module}`)).join(' · ')}>
                                                {MODULES.map((module) => (
                                                    <span key={module} className={`role-strip-dot${modules.includes(module) ? ' on' : ''}`} style={modules.includes(module) ? { background: roleColor(module) } : undefined} />
                                                ))}
                                            </div>
                                        )}
                                        {modules.length > 0 && (
                                            <div className="role-item-chips">
                                                {modules.slice(0, 6).map((module) => (
                                                    <span key={module} className="role-chip">{t(`permissions.modules.${module}`)}</span>
                                                ))}
                                                {modules.length > 6 && <span className="role-chip role-chip--more">+{modules.length - 6}</span>}
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                <div className="card col-12 col-lg-8">
                    {!selectedRole ? (
                        <div style={{ display: 'grid', gap: 4 }}>
                            <h3><Shield size={16} /> {t('pages.roles.roles')}</h3>
                            <EmptyState title={t('pages.roles.selectRole')} description={t('pages.roles.editHint')} />
                        </div>
                    ) : (
                        <>
                            <div className="role-tabs">
                                <button type="button" className={`role-tab${tab === 'edit' ? ' active' : ''}`} onClick={() => setTab('edit')}>{t('pages.roles.editTab')}</button>
                                <button type="button" className={`role-tab${tab === 'matrix' ? ' active' : ''}`} onClick={() => setTab('matrix')}>{t('pages.roles.matrixTab')}</button>
                                <span className="role-tabs-spacer" />
                                {tab === 'matrix' && matrix && matrix.length > 0 && (
                                    <button type="button" className="btn btn-secondary btn-sm" onClick={exportMatrix}><Download size={13} /> {t('pages.roles.matrixExport')}</button>
                                )}
                                {selectedRole.id && !isSystemSelected && (
                                    <button type="button" className="btn btn-danger btn-sm" onClick={removeRole}><Trash2 size={13} /> {t('pages.roles.delete')}</button>
                                )}
                            </div>

                            {tab === 'edit' ? (
                                <div style={{ display: 'grid', gap: 12 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                        <h3 style={{ margin: 0 }}>{selectedRole.id ? t('pages.roles.editRole') : t('pages.roles.newRole')}</h3>
                                        {isSystemSelected && <span className="role-chip role-chip--system"><Lock size={11} /> {t('pages.roles.systemRole')}</span>}
                                        {coverageOf(selectedRole) > 0 && <span className="role-chip" style={{ color: '#0f172a' }}><BarChart3 size={11} /> %{coverageOf(selectedRole)}</span>}
                                        {weightedCoverage(selectedRole) > 0 && <span className="role-chip" title={t('pages.roles.weightedCoverage')}><Gauge size={11} /> %{weightedCoverage(selectedRole)}</span>}
                                        <span className="role-chip"><Layers size={11} /> {enabledModules(selectedRole)} {t('pages.roles.modulesShort')}</span>
                                        {selectedRole.user_count > 0 && <span className="role-chip"><Users size={11} /> {selectedRole.user_count}</span>}
                                        <div className="role-edit-bar">
                                            <span className="role-edit-bar-fill" style={{ width: `${coverageOf(selectedRole)}%` }} />
                                        </div>
                                    </div>
                                    {!selectedRole.id && <p className="role-hint">{t('pages.roles.newRoleHint')}</p>}
                                    {isSystemSelected && <p className="role-hint"><Lock size={13} /> {t('pages.roles.systemRoleHint')}</p>}

                                    {dirty && (
                                        <div className="role-dirty-bar">
                                            <span><RefreshCw size={12} /> {t('pages.roles.unsavedChanges')}</span>
                                            <button type="button" className="btn btn-sm" onClick={undoChanges}><Undo2 size={12} /> {t('pages.roles.revert')}</button>
                                        </div>
                                    )}

                                    <input value={selectedRole.name} onChange={(e) => setSelectedRole({ ...selectedRole, name: e.target.value })} placeholder={t('pages.roles.roleName')} />
                                    <textarea value={selectedRole.description || ''} onChange={(e) => setSelectedRole({ ...selectedRole, description: e.target.value })} placeholder={t('pages.roles.description')} rows={2} />

                                    <div className="role-bars">
                                        <div className="role-bars-right">
                                            <div className="role-presets-inline">
                                                <Dropdown
                                                    trigger={<button type="button" className="btn btn-sm"><Wand2 size={13} /> {t('pages.roles.presetTitle')} <ChevronDown size={13} /></button>}
                                                >
                                                    <button type="button" className="role-menu-item" onClick={() => applyPreset('admin')}><CheckCheck size={14} /> {t('pages.roles.presetAdmin')}</button>
                                                    <button type="button" className="role-menu-item" onClick={() => applyPreset('editor')}><PenToolDot size={14} /> {t('pages.roles.presetEditor')}</button>
                                                    <button type="button" className="role-menu-item" onClick={() => applyPreset('contributor')}><Feather size={14} /> {t('pages.roles.presetContributor')}</button>
                                                    <button type="button" className="role-menu-item" onClick={() => applyPreset('viewer')}><EyeDot size={14} /> {t('pages.roles.presetViewer')}</button>
                                                    <div className="role-menu-sep" />
                                                    <button type="button" className="role-menu-item" onClick={applyGroupAll}><ListChecks size={14} /> {t('pages.roles.allOn')}</button>
                                                    <button type="button" className="role-menu-item" onClick={() => applyPreset('')} disabled={isSystemSelected}><Ban size={14} /> {t('pages.roles.allOff')}</button>
                                                </Dropdown>
                                            </div>
                                            <button type="button" className="btn btn-sm" onClick={toggleAllGroups} title={t('pages.roles.collapseAll')}>
                                                <ChevronsUpDown size={13} /> {allGroupsVisible ? t('pages.roles.collapseAll') : t('pages.roles.expandAll')}
                                            </button>
                                            <button type="button" className={`btn btn-sm${showLegend ? ' btn-secondary' : ''}`} onClick={() => setShowLegend((v) => !v)}>
                                                <Info size={13} /> {t('pages.roles.legend')}
                                            </button>
                                            <div style={{ position: 'relative' }}>
                                                <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
                                                <input value={moduleSearch} onChange={(e) => setModuleSearch(e.target.value)} placeholder={t('pages.roles.moduleSearch')} className="role-toolbar-input" />
                                            </div>
                                            <label className="role-filter-check">
                                                <input type="checkbox" checked={onlyGranted} onChange={(e) => setOnlyGranted(e.target.checked)} />
                                                {t('pages.roles.onlyGranted')}
                                            </label>
                                        </div>
                                    </div>

                                    {showLegend && (
                                        <div className="role-legend">
                                            {actions.map((action) => {
                                                const meta = actionMeta(action);
                                                const supporting = selectedRole.permissions.filter((permission) => actionsFor(permission.module).includes(action));
                                                const count = supporting.filter((p) => p[action]).length;
                                                return (
                                                    <div key={action} className="role-legend-item">
                                                        <span className="role-legend-icon" style={{ background: meta.bg, color: meta.color }}>{meta.icon}</span>
                                                        <div className="role-legend-body">
                                                            <strong>{t(`permissions.actions.${action.replace('can_', '')}`)}</strong>
                                                            <span title={meta.descKey ? t(`pages.roles.${meta.descKey}`) : ''}>{count}/{supporting.length} {t('pages.roles.modulesShort').toLowerCase()}</span>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    <div className="table-wrap role-perm-scroll">
                                        <table className="role-perm-table">
                                            <thead>
                                                <tr>
                                                    <th>{t('pages.roles.module')}</th>
                                                    {actions.map((action) => {
                                                        const meta = actionMeta(action);
                                                        const supporting = selectedRole.permissions.filter((permission) => actionsFor(permission.module).includes(action));
                                                        const anyOn = supporting.some((p) => p[action]);
                                                        const allOn = supporting.every((p) => p[action]);
                                                        return (
                                                            <th key={action}>
                                                                <div className="role-col-inner">
                                                                    <span className="role-col-label" style={{ color: meta.color }}>
                                                                        <span className="role-col-icon" style={{ background: meta.bg }}>{meta.icon}</span>
                                                                        {t(`permissions.actions.${action.replace('can_', '')}`)}
                                                                    </span>
                                                                    <div className="role-col-actions">
                                                                        <button type="button" className="role-mini-btn" title={t('pages.roles.columnAllOn')} onClick={() => setColumn(action, true)}><Check size={12} /></button>
                                                                        <TriCheck value={allOn ? true : anyOn ? null : false} onChange={(v) => setColumn(action, v)} title={t('pages.roles.columnTooltip')} />
                                                                        <button type="button" className="role-mini-btn" title={t('pages.roles.columnAllOff')} onClick={() => setColumn(action, false)}><Eraser size={12} /></button>
                                                                    </div>
                                                                </div>
                                                            </th>
                                                        );
                                                    })}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {MODULE_GROUPS.map((group) => {
                                                    const groupPermissions = selectedRole.permissions.filter((permission) => group.modules.includes(permission.module));
                                                    const groupOn = groupPermissions.some((permission) => actionsFor(permission.module).some((action) => permission[action]));
                                                    const groupAll = groupPermissions.every((permission) => actionsFor(permission.module).every((action) => permission[action]));
                                                    const visible = groupPermissions.filter((permission) => {
                                                        const label = t(`permissions.modules.${permission.module}`).toLowerCase();
                                                        const query = moduleSearch.trim().toLowerCase();
                                                        return (!query || label.includes(query)) && (!onlyGranted || actionsFor(permission.module).some((action) => permission[action]));
                                                    });
                                                    if (visible.length === 0) return null;
                                                    return (
                                                        <Fragment key={group.key}>
                                                            {isCollapsibleGroup(group) && (
                                                                <tr className="role-group-row">
                                                                    <td colSpan={actions.length + 1} onClick={() => toggleGroup(group.key)}>
                                                                        <div className="role-group-inner">
                                                                            <span className={`role-group-chevron${collapsed[group.key] ? '' : ' open'}`}><ChevronDown size={14} /></span>
                                                                            <span className="role-group-check" onClick={(e) => e.stopPropagation()}>
                                                                                <TriCheck value={groupAll ? true : groupOn ? null : false} onChange={() => setGroup(group.key, groupOn ? false : true)} title={t('pages.roles.groupTooltip')} />
                                                                            </span>
                                                                <span className="role-group-label">{t(`nav.${group.key}`)}</span>
                                                                {groupPermissions.reduce((sum, p) => sum + countEnabled(p), 0) > 0 && (
                                                                    <span className="role-group-meta">
                                                                        {groupPermissions.reduce((sum, p) => sum + countEnabled(p), 0)}/{groupPermissions.reduce((sum, p) => sum + actions.filter((a) => actionsFor(p.module).includes(a)).length, 0)}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                                            {!collapsed[group.key] && visible.map((permission) => {
                                                                const allowed = actionsFor(permission.module);
                                                                const rowAllowed = actions.filter((action) => allowed.includes(action));
                                                                const enabledCount = rowAllowed.filter((action) => permission[action]).length;
                                                                const rowAll = enabledCount === rowAllowed.length;
                                                                const rowNone = enabledCount === 0;
                                                                const ratio = rowAllowed.length ? enabledCount / rowAllowed.length : 0;
                                                                return (
                                                                    <tr key={permission.module} className="role-data-row">
                                                                        <td className="role-module-cell">
                                                                            <div className="role-module-inner">
                                                                                <TriCheck value={rowAll ? true : rowNone ? false : null} onChange={(v) => setRow(permission.module, v)} title={t('pages.roles.rowTooltip')} />
                                                                                <span className="role-module-dot" style={{ background: roleColor(permission.module) }} />
                                                                                <div className="role-module-name-wrap">
                                                                                    <span className="role-module-name">{t(`permissions.modules.${permission.module}`)}</span>
                                                                                    <span className="role-module-bar">
                                                                                        <span className="role-module-bar-fill" style={{ width: `${ratio * 100}%` }} />
                                                                                    </span>
                                                                                </div>
                                                                            </div>
                                                                        </td>
                                                                        {actions.map((action) => {
                                                                            const meta = actionMeta(action);
                                                                            const on = Boolean(permission[action]);
                                                                            return allowed.includes(action) ? (
                                                                                <td key={action} className="role-perm-check" style={{ textAlign: 'center' }}>
                                                                                    <span className={`role-cell-switch${on ? ' on' : ''}`} style={{ borderColor: on ? meta.color : '#e2e8f0', background: on ? meta.bg : 'transparent', color: on ? meta.color : '#cbd5e1' }}>
                                                                                        <input type="checkbox" checked={on} onChange={(e) => updatePermission(permission.module, action, e.target.checked)} />
                                                                                        {meta.icon}
                                                                                    </span>
                                                                                </td>
                                                                            ) : (
                                                                                <td key={action} className="role-perm-check role-cell-na" style={{ textAlign: 'center' }} title={t('pages.roles.notApplicable')}>—</td>
                                                                            );
                                                                        })}
                                                                    </tr>
                                                                );
                                                            })}
                                                        </Fragment>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>

                                    <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                                        {dirty && (
                                            <button type="button" className="btn" onClick={undoChanges}><Undo2 size={14} /> {t('pages.roles.revert')}</button>
                                        )}
                                        <button type="button" className="btn btn-primary" onClick={saveRole} disabled={saving || !String(selectedRole.name || '').trim()}>
                                            <Save size={14} /> {saving ? t('common.loading') : t('pages.roles.save')}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div style={{ display: 'grid', gap: 12 }}>
                                    <h3>{t('pages.roles.matrixTab')}</h3>
                                    <p className="role-hint"><Shield size={13} /> {t('pages.roles.matrixHint')}</p>
                                    <div className="role-presets">
                                        <div style={{ position: 'relative', flex: 1, minWidth: 140 }}>
                                            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
                                            <input value={matrixSearch} onChange={(e) => setMatrixSearch(e.target.value)} placeholder={t('pages.roles.matrixRoleSearch')} style={{ paddingLeft: 30, width: '100%' }} />
                                        </div>
                                    </div>
                                    {!matrix ? (
                                        <p>{t('common.loading')}</p>
                                    ) : matrix.length === 0 ? (
                                        <EmptyState title={t('pages.roles.matrixTab')} description={t('pages.roles.matrixHint')} />
                                    ) : (
                                        <div className="table-wrap role-perm-scroll">
                                            <table className="role-perm-table role-matrix-table">
                                                <thead>
                                                    <tr>
                                                        <th>{t('pages.roles.module')}</th>
                                                        {matrix.filter((role) => !matrixSearch.trim() || role.name.toLowerCase().includes(matrixSearch.trim().toLowerCase())).map((role) => (
                                                            <th key={role.id} className="role-matrix-header">
                                                                <div className="role-col-inner">
                                                                    <span className="role-matrix-dot" style={{ background: roleColor(role.name) }} />
                                                                    <span className="role-matrix-role">{role.name}{role.is_system ? ' 🔒' : ''}</span>
                                                                </div>
                                                            </th>
                                                        ))}
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {MODULE_GROUPS.map((group) => {
                                                        const matrixRoles = matrix.filter((role) => !matrixSearch.trim() || role.name.toLowerCase().includes(matrixSearch.trim().toLowerCase()));
                                                        return (
                                                            <Fragment key={group.key}>
                                                                <tr className="role-group-row">
                                                                    <td colSpan={matrixRoles.length + 1} onClick={() => toggleGroup(group.key)}>
                                                                        <div className="role-group-inner">
                                                                            {isCollapsibleGroup(group)
                                                                                ? <span className={`role-group-chevron${collapsed[group.key] ? '' : ' open'}`}><ChevronDown size={14} /></span>
                                                                                : <span className="role-group-chevron-placeholder" />}
                                                                            <span className="role-group-label">{t(`nav.${group.key}`)}</span>
                                                                        </div>
                                                                    </td>
                                                                </tr>
                                                                {!collapsed[group.key] && group.modules.map((module) => {
                                                                    const rowActions = actions.filter((action) => actionsFor(module).includes(action));
                                                                    return (
                                                                        <tr key={module}>
                                                                            <td className="role-module-cell">
                                                                                <div className="role-module-inner">
                                                                                    <span className="role-module-dot" style={{ background: roleColor(module) }} />
                                                                                    <span className="role-module-name">{t(`permissions.modules.${module}`)}</span>
                                                                                </div>
                                                                            </td>
                                                                            {matrixRoles.map((role) => {
                                                                                const permission = role.permissions?.find((item) => item.module === module);
                                                                                const enabled = rowActions.filter((action) => permission && permission[action]);
                                                                                const ratio = rowActions.length ? enabled.length / rowActions.length : 0;
                                                                                return (
                                                                                    <td key={role.id} className="role-perm-check" style={enabled.length > 0 ? { background: `rgba(16,185,129,${(0.08 + ratio * 0.22).toFixed(3)})` } : undefined}>
                                                                                        {enabled.length > 0 ? (
                                                                                            <div style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                                                                                                {rowActions.map((action) => {
                                                                                                    const meta = actionMeta(action);
                                                                                                    const on = Boolean(permission && permission[action]);
                                                                                                    return <span key={action} className={`role-cell-dot${on ? ' on' : ''}`} style={on ? { background: meta.color } : undefined} title={`${t(`permissions.actions.${action.replace('can_', '')}`)}: ${on ? t('common.yes') : t('common.no')}`} />;
                                                                                                })}
                                                                                            </div>
                                                                                        ) : (
                                                                                            <span className="role-cell-empty">—</span>
                                                                                        )}
                                                                                    </td>
                                                                                );
                                                                            })}
                                                                        </tr>
                                                                    );
                                                                })}
                                                            </Fragment>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

const PenToolDot = ({ size = 14 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>;
const EyeDot = ({ size = 14 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>;

export default RolesPage;