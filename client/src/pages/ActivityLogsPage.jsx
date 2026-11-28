import { Fragment, useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, RotateCcw, Search, RefreshCw } from 'lucide-react';
import api from '../services/api';

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_LIMIT = 50;

const BOOLEAN_FIELDS = ['status', 'show_in_menu', 'show_in_footer', 'recaptcha_enabled', 'smtp_secure'];

const emptyFilters = {
    q: '',
    username: '',
    ip: '',
    start_date: '',
    end_date: ''
};

const formatDateTime = (value) => {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
};

const getActionVariant = (action = '') => {
    const normalized = String(action).toLowerCase();
    if (normalized.startsWith('create') || normalized.startsWith('add') || normalized.startsWith('login')) return 'success';
    if (normalized.startsWith('delete') || normalized.startsWith('purge') || normalized.startsWith('logout')) return 'danger';
    if (normalized.startsWith('update') || normalized.startsWith('restore')) return 'info';
    return 'neutral';
};

const ACTION_LABELS = {
    create: 'Oluşturma',
    add: 'Ekleme',
    login: 'Giriş',
    update: 'Güncelleme',
    edit: 'Düzenleme',
    save: 'Kaydetme',
    restore: 'Geri Yükleme',
    upload: 'Yükleme',
    reorder: 'Sıralama',
    sort: 'Sıralama',
    delete: 'Silme',
    remove: 'Kaldırma',
    logout: 'Çıkış',
    purge: 'Temizleme'
};

const MODULE_LABELS = {
    settings: 'Site Ayarlar?ı',
    system: 'Sistem Ayarlar?ı',
    users: 'Kullanıcılar',
    roles: 'Roller & Yetkiler',
    pages: 'Sayfalar',
    sliders: 'Slider',
    gallery: 'Foto Galeri',
    categories: 'Kategoriler',
    departments: 'Departmanlar',
    branches: 'Şubeler ve Departmanlar',
    bank_accounts: 'Banka Hesapları',
    'bank-accounts': 'Banka Hesapları',
    invoices: 'Faturalar',
    news: 'Haberler',
    media: 'Medya Kütüphanesi',
    dashboard: 'Panel',
    forms: 'Formlar',
    messages: 'Mesajlar',
    'activity-logs': 'İşlem Kayıtları',
    auth: 'Oturum'
};

const FIELD_LABELS = {
    site_title: 'Site Başlığı',
    site_description: 'Site Açıklaması',
    site_slogan: 'Slogan',
    site_logo: 'Logo',
    favicon: 'Favicon',
    theme_color: 'Tema Rengi',
    contact_phone: 'Telefon',
    contact_email: 'E-Posta',
    contact_address: 'Adres',
    module_visibility: 'Modül Görünürlüğü',
    site_languages: 'Site Dilleri',
    system_image_1: '1. Resim',
    system_image_2: '2. Resim',
    recaptcha_enabled: 'reCAPTCHA Aktif',
    recaptcha_site_key: 'reCAPTCHA Site Key',
    recaptcha_secret_key: 'reCAPTCHA Secret Key',
    smtp_host: 'SMTP Sunucu',
    smtp_port: 'SMTP Port',
    smtp_username: 'SMTP Kullanıcı Adı',
    smtp_password: 'SMTP Şifresi',
    smtp_secure: 'SSL/TLS Kullan',
    smtp_sender_name: 'Gönderen Adı',
    system_page_size: 'Sayfa Başına Kayıt',
    title: 'Başlık',
    subtitle: 'Alt Başlık',
    short_title: 'Kısa Başlık',
    summary: 'Özet',
    seo_title: 'SEO Başlığı',
    seo_description: 'SEO Açıklaması',
    seo_keywords: 'SEO Anahtar Kelimeleri',
    slug: 'URL Adresi',
    cover_image: 'Kapak Görseli',
    web_image: 'Web Görseli',
    mobile_image: 'Mobil Görsel',
    link_url: 'Bağlantı Adresi',
    link_title: 'Buton Metni',
    type: 'Tür',
    start_date: 'Başlangıç Tarihi',
    end_date: 'Bitiş Tarihi',
    category_id: 'Kategori',
    branch_id: 'Şube',
    contact_name: 'Yetkili Adı',
    website: 'Web Sitesi',
    opening_hours: 'Açılış Saati',
    closing_hours: 'Kapanış Saati',
    whatsapp: 'WhatsApp',
    fax: 'Faks',
    country: 'Ülke',
    city: 'Şehir',
    district: 'İlçe',
    postal_code: 'Posta Kodu',
    map_code: 'Harita Kodu',
    lat: 'Enlem',
    lng: 'Boylam',
    first_name: 'Ad',
    last_name: 'Soyad',
    show_in_menu: 'Menüde Göster',
    show_in_footer: 'Alt Bilgide Göster',
    translations: 'Çeviriler',
    settings: 'Ayarlar?',
    description: 'Açıklama',
    content: 'İçerik',
    name: 'Ad',
    username: 'Kullanıcı Adı',
    password: 'Şifre',
    email: 'E-Posta',
    phone: 'Telefon',
    address: 'Adres',
    status: 'Durum',
    image: 'Görsel',
    image_url: 'Görsel',
    order_index: 'Sıra No',
    parent_id: 'Üst Kayıt',
    role_id: 'Rol',
    iban: 'IBAN',
    balance: 'Bakiye',
    currency: 'Para Birimi',
    account_name: 'Hesap Adı',
    branch_name: 'Şube Adı',
    department_name: 'Departman Adı',
    price: 'Fiyat',
    date: 'Tarih'
};

const formatAction = (action = '') => {
    const normalized = String(action).toLowerCase();
    const matched = Object.keys(ACTION_LABELS).find((key) => normalized.startsWith(key));
    return matched ? ACTION_LABELS[matched] : action;
};

const formatModule = (module = '') => MODULE_LABELS[String(module).toLowerCase()] || module;

const fieldLabel = (key) => FIELD_LABELS[String(key)] || String(key);

const isBooleanField = (key) => BOOLEAN_FIELDS.includes(String(key).split('.').pop());

const rawText = (value) => (value === undefined || value === null ? '' : String(value));

const truncateValue = (value) => {
    const text = typeof value === 'string' ? value : JSON.stringify(value);
    if (!text) return '-';
    return text.length > 90 ? `${text.slice(0, 90)}…` : text;
};

const formatFieldValue = (key, value) => {
    if (isBooleanField(key)) {
        if (value === '1' || value === 1 || value === true) return 'Aktif';
        if (value === '0' || value === 0 || value === false) return 'Pasif';
    }
    return truncateValue(value);
};

const parseValueObject = (raw) => {
    if (!raw) return null;
    try {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
        if (!Object.keys(parsed).length) return null;
        return parsed;
    } catch {
        return null;
    }
};

const JSON_STRING_KEYS = ['site_languages', 'module_visibility', 'translations'];

const describeLanguages = (list) => list
    .map((lang) => {
        const name = lang?.name || String(lang?.code || '').toUpperCase();
        const tags = [];
        if (lang?.isMain) tags.push('Ana Dil');
        if (lang?.active === false) tags.push('Pasif');
        return tags.length ? `${name} (${tags.join(', ')})` : name;
    })
    .join(', ');

const flattenValues = (obj, prefix = '', depth = 0) => {
    const pairs = [];
    Object.entries(obj || {}).forEach(([key, value]) => {
        const path = prefix ? `${prefix}.${key}` : key;
        const baseKey = key.split('.').pop();

        if (typeof value === 'string' && JSON_STRING_KEYS.includes(baseKey)) {
            try {
                const parsed = JSON.parse(value);
                if (baseKey === 'site_languages' && Array.isArray(parsed)) {
                    pairs.push([path, describeLanguages(parsed)]);
                    return;
                }
                if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                    pairs.push(...flattenValues(parsed, path, depth + 1));
                    return;
                }
            } catch {
                // keep raw string
            }
        }

        if (Array.isArray(value)) {
            if (value.every((item) => item && typeof item === 'object' && !Array.isArray(item) && 'key_name' in item)) {
                value.forEach((item) => {
                    let processedValue = item.key_value;
                    if (JSON_STRING_KEYS.includes(item.key_name)) {
                        try {
                            const parsed = JSON.parse(item.key_value);
                            if (item.key_name === 'site_languages' && Array.isArray(parsed)) {
                                processedValue = describeLanguages(parsed);
                            } else if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                                const nested = flattenValues(parsed, '', 0);
                                processedValue = nested.map(([, v]) => v).join(', ');
                            }
                        } catch { /* keep raw string */ }
                    } else if (BOOLEAN_FIELDS.includes(item.key_name)) {
                        processedValue = (item.key_value === '1' || item.key_value === 1 || item.key_value === true) ? 'Aktif' : 'Pasif';
                    }
                    pairs.push([`${path}.${item.key_name}`, processedValue]);
                });
            } else {
                pairs.push([path, value.length ? describeLanguages(value.filter((item) => item && typeof item === 'object')) || JSON.stringify(value) : '']);
            }
        } else if (value && typeof value === 'object' && depth < 3) {
            pairs.push(...flattenValues(value, path, depth + 1));
        } else {
            pairs.push([path, typeof value === 'boolean' ? (value ? 'Aktif' : 'Pasif') : value]);
        }
    });
    return pairs;
};

const buildChanges = (rawOld, rawNew) => {
    const oldObj = parseValueObject(rawOld);
    const newObj = parseValueObject(rawNew);
    if (!oldObj && !newObj) return [];

    const toMap = (pairs) => Object.fromEntries(pairs);
    const oldMap = toMap(flattenValues(oldObj || {}));
    const newMap = toMap(flattenValues(newObj || {}));

    return [...new Set([...Object.keys(oldMap), ...Object.keys(newMap)])]
        .map((key) => ({
            key,
            label: key.split('.').map(fieldLabel).join(' › '),
            from: oldMap[key],
            to: newMap[key],
            fromEmpty: !rawText(oldMap[key]),
            toEmpty: !rawText(newMap[key])
        }))
        .filter((change) => {
            if (change.fromEmpty !== change.toEmpty) return true;
            if (isBooleanField(change.key)) return true;
            return rawText(change.from) !== rawText(change.to);
        });
};

const getPageNumbers = (current, totalPages) => {
    const pages = [];
    const start = Math.max(1, current - 2);
    const end = Math.min(totalPages, start + 4);
    for (let i = start; i <= end; i += 1) pages.push(i);
    return pages;
};

const ActivityLogsPage = () => {
    const [filters, setFilters] = useState(emptyFilters);
    const [appliedFilters, setAppliedFilters] = useState(emptyFilters);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(DEFAULT_LIMIT);
    const [logs, setLogs] = useState([]);
    const [pagination, setPagination] = useState({ page: 1, total: 0, total_pages: 1 });
    const [loading, setLoading] = useState(true);
    const [expandedIds, setExpandedIds] = useState({});
    const [refreshKey, setRefreshKey] = useState(0);

    const fetchLogs = useCallback(async (currentPage, currentLimit, currentFilters) => {
        try {
            setLoading(true);
            const token = localStorage.getItem('authToken');
            const params = new URLSearchParams({
                page: String(currentPage),
                limit: String(currentLimit)
            });

            Object.entries(currentFilters).forEach(([key, value]) => {
                if (String(value || '').trim()) params.set(key, String(value).trim());
            });

            const response = await api.get(`/admin/activity-logs?${params.toString()}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            const data = response.data?.data || {};
            setLogs(data.logs || []);
            setPagination(data.pagination || { page: currentPage, total: 0, total_pages: 1 });
        } catch (error) {
            console.error('Activity logs fetch failed:', error);
            setLogs([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchLogs(page, limit, appliedFilters);
    }, [fetchLogs, page, limit, appliedFilters, refreshKey]);

    const handleFilterSubmit = (event) => {
        event?.preventDefault();
        setPage(1);
        setAppliedFilters({ ...filters });
    };

    const handleFilterReset = () => {
        setFilters(emptyFilters);
        setAppliedFilters(emptyFilters);
        setPage(1);
    };

    const handlePageChange = (nextPage) => {
        setPage((prev) => Math.min(Math.max(1, nextPage), pagination.total_pages || 1));
    };

    const handleLimitChange = (event) => {
        setLimit(Number(event.target.value) || DEFAULT_LIMIT);
        setPage(1);
    };

    const updateFilter = (field, value) => {
        setFilters((prev) => ({ ...prev, [field]: value }));
    };

    const toggleExpanded = (id) => {
        setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const from = pagination.total === 0 ? 0 : (pagination.page - 1) * limit + 1;
    const to = Math.min(pagination.total, pagination.page * limit);
    const pageNumbers = getPageNumbers(pagination.page, pagination.total_pages);

    return (
        <div className="page activity-logs-page">
            <div className="page-header-block">
                <h2 className="page-title">İşlem Kayıtları</h2>
                <p className="page-header-desc">Sistemde yapılan tüm işlemlerin tarih, kullanıcı, IP ve detay kayıtları</p>
            </div>

            <form className="card activity-filters" onSubmit={handleFilterSubmit}>
                <label className="activity-filter activity-filter--wide">
                    <span>Genel Arama</span>
                    <div className="activity-search-wrap">
                        <Search size={15} />
                        <input
                            type="text"
                            value={filters.q}
                            placeholder="Kullanıcı, işlem, modül, IP veya detay ara..."
                            onChange={(e) => updateFilter('q', e.target.value)}
                        />
                    </div>
                </label>
                <label className="activity-filter">
                    <span>Kullanıcı</span>
                    <input
                        type="text"
                        value={filters.username}
                        placeholder="Kullanıcı adı"
                        onChange={(e) => updateFilter('username', e.target.value)}
                    />
                </label>
                <label className="activity-filter">
                    <span>IP Adresi</span>
                    <input
                        type="text"
                        value={filters.ip}
                        placeholder="Örn. 192.168."
                        onChange={(e) => updateFilter('ip', e.target.value)}
                    />
                </label>
                <label className="activity-filter">
                    <span>Başlangıç Tarihi</span>
                    <input
                        type="date"
                        value={filters.start_date}
                        onChange={(e) => updateFilter('start_date', e.target.value)}
                    />
                </label>
                <label className="activity-filter">
                    <span>Bitiş Tarihi</span>
                    <input
                        type="date"
                        value={filters.end_date}
                        onChange={(e) => updateFilter('end_date', e.target.value)}
                    />
                </label>
                <div className="activity-filter-actions">
                    <button type="submit" className="btn btn-primary btn-sm">
                        <Search size={15} />
                        Filtrele
                    </button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={handleFilterReset} title="Filtreleri sıfırla">
                        <RotateCcw size={15} />
                    </button>
                    <button
                        type="button"
                        className="btn btn-secondary btn-sm activity-refresh-btn"
                        onClick={() => setRefreshKey((key) => key + 1)}
                        title="Yenile"
                    >
                        <RefreshCw size={15} className={loading ? 'spin' : ''} />
                    </button>
                </div>
            </form>

            <div className="card activity-table-card">
                <div className="activity-table-head">
                    <div className="activity-pagination-info">
                        Toplam <strong>{pagination.total}</strong> kayıt
                        {pagination.total > 0 && <span> • {from} - {to} arası gösteriliyor</span>}
                    </div>
                    <label className="activity-limit-wrap">
                        <span>Sayfada göster:</span>
                        <select className="activity-limit-select" value={limit} onChange={handleLimitChange} aria-label="Sayfa başına kayıt sayısı">
                            {PAGE_SIZE_OPTIONS.map((option) => (
                                <option key={option} value={option}>{option} kayıt</option>
                            ))}
                        </select>
                    </label>
                </div>
                <div className="table-scroll">
                    <table className="activity-logs-table">
                        <thead>
                            <tr>
                                <th>Tarih / Saat</th>
                                <th>Kullanıcı</th>
                                <th>IP Adresi</th>
                                <th>Modül</th>
                                <th>İşlem</th>
                                <th>Kayıt</th>
                                <th>Detaylar</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 6 }).map((_, index) => (
                                    <tr key={`skeleton-${index}`} className="activity-skeleton-row">
                                        {Array.from({ length: 7 }).map((__, cellIndex) => (
                                            <td key={cellIndex}><span className="skeleton-line" /></td>
                                        ))}
                                    </tr>
                                ))
                            ) : !logs.length ? (
                                <tr>
                                    <td colSpan={7}>
                                        <div className="activity-empty-state">
                                            <Search size={26} />
                                            <strong>Kayıt bulunamadı</strong>
                                            <span>Arama kriterlerinizi değiştirerek tekrar deneyin.</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : logs.map((log) => {
                                const changes = buildChanges(log.old_values, log.new_values);
                                const hasDetail = changes.length > 0;
                                return (
                                    <Fragment key={log.id}>
                                        <tr className={expandedIds[log.id] ? 'expanded' : ''}>
                                            <td className="activity-date">{formatDateTime(log.created_at)}</td>
                                            <td>
                                                {log.username ? (
                                                    <span className="activity-user-cell">
                                                        <span className="user-avatar-circle">{String(log.username).charAt(0).toUpperCase()}</span>
                                                        {log.username}
                                                    </span>
                                                ) : '-'}
                                            </td>
                                            <td><span className="ip-pill">{log.ip_address || '-'}</span></td>
                                            <td><span className="module-chip">{formatModule(log.module)}</span></td>
                                            <td>
                                                <span className={`activity-badge activity-badge--${getActionVariant(log.action)}`}>
                                                    {formatAction(log.action)}
                                                </span>
                                            </td>
                                            <td className="activity-record-id">{log.record_id ? `#${log.record_id}` : '-'}</td>
                                            <td
                                                className={`activity-details${hasDetail ? ' expandable' : ''}`}
                                                onClick={() => hasDetail && toggleExpanded(log.id)}
                                                title={hasDetail ? 'Detayları görmek için tıklayın' : undefined}
                                            >
                                                <span className="activity-details-text">{log.details || '-'}</span>
                                                {hasDetail && (
                                                    <ChevronDown size={13} className={`details-chevron${expandedIds[log.id] ? ' open' : ''}`} />
                                                )}
                                            </td>
                                        </tr>

                                        {hasDetail && expandedIds[log.id] && (
                                            <tr key={`${log.id}-detail`} className="activity-expanded-row">
                                                <td colSpan={7}>
                                                    <div className="activity-detail-panel">
                                                        <p className="panel-title">Değişiklik Detayları</p>
                                                        <ul className="activity-change-list">
                                                            {changes.map((change) => {
                                                                const fromText = change.fromEmpty ? null : formatFieldValue(change.key, change.from);
                                                                const toText = change.toEmpty ? null : formatFieldValue(change.key, change.to);

                                                                if (change.fromEmpty) {
                                                                    return (
                                                                        <li key={change.key}>
                                                                            <span className="change-field">{change.label}</span> eklendi:
                                                                            <span className="val-new">{toText}</span>
                                                                        </li>
                                                                    );
                                                                }

                                                                if (change.toEmpty) {
                                                                    return (
                                                                        <li key={change.key}>
                                                                            <span className="change-field">{change.label}</span> kaldırıldı
                                                                            (<span className="val-old">{fromText}</span>)
                                                                        </li>
                                                                    );
                                                                }

                                                                return (
                                                                    <li key={change.key}>
                                                                        <span className="change-field">{change.label}</span> güncellendi:
                                                                        <span className="val-old">{fromText}</span>
                                                                        <ChevronRight size={12} className="change-arrow" />
                                                                        <span className="val-new">{toText}</span>
                                                                    </li>
                                                                );
                                                            })}
                                                        </ul>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </Fragment>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <div className="activity-pagination">
                    <div className="activity-pagination-controls">
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={pagination.page <= 1}
                            onClick={() => handlePageChange(pagination.page - 1)}
                            aria-label="Önceki sayfa"
                        >
                            <ChevronLeft size={15} />
                        </button>

                        <div className="activity-page-numbers">
                            {pageNumbers.map((pageNumber) => (
                                <button
                                    key={pageNumber}
                                    type="button"
                                    className={`page-num${pageNumber === pagination.page ? ' active' : ''}`}
                                    onClick={() => handlePageChange(pageNumber)}
                                >
                                    {pageNumber}
                                </button>
                            ))}
                        </div>

                        <span className="activity-page-indicator">Sayfa {pagination.page} / {pagination.total_pages}</span>

                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={pagination.page >= pagination.total_pages}
                            onClick={() => handlePageChange(pagination.page + 1)}
                            aria-label="Sonraki sayfa"
                        >
                            <ChevronRight size={15} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ActivityLogsPage;
