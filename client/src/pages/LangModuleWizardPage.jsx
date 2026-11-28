import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import {
    Box,
    ChevronDown,
    Cog,
    FileText,
    Files,
    FolderOpen,
    History,
    Image as ImageIcon,
    Images,
    Inbox,
    KeyRound,
    Camera,
    Languages,
    LayoutDashboard,
    MapPin,
    Network,
    Plus,
    Receipt,
    Settings,
    ShieldCheck,
    Star,
    Tags,
    Trash2,
    Users,
    Wallet,
    Zap,
    Globe2,
    Building2,
    Building,
    FolderKanban,
    Handshake,
    MessageCircleQuestion,
    Newspaper,
    UsersRound,
    Cookie,
    Folders,
    AtSign,
    ThumbsUp,
    Share2
} from 'lucide-react';
import api from '../services/api';
import { navigation } from '../config/navigation';
import { COMMON_LANGUAGES, DEFAULT_LANGUAGES, FULL_LANGUAGES, flagFor } from '../config/languages';
import { useLanguages } from '../context/LanguageContext';
import FloatingSaveBar from '../components/FloatingSaveBar';
import Flag from '../components/Flag';
import SaveSuccessModal from '../components/SaveSuccessModal';

const wizardTabs = [
    { value: 'module', label: 'Modül Yönetimi' },
    { value: 'language', label: 'Dil Yönetimi' }
];

const MODULE_VISIBILITY_KEY = 'module_visibility';
const SITE_LANGUAGES_KEY = 'site_languages';

const MODULE_ICONS = {
    dashboard: LayoutDashboard,
    settings: Settings,
    institution: Building2,
    invoice: FileText,
    branches: MapPin,
    bankAccounts: Wallet,
    departments: Network,
    pages: Files,
    media: FolderOpen,
    photos: Camera,
    sliders: Images,
    gallery: ImageIcon,
    forms: Inbox,
    superadmin: ShieldCheck,
    langModule: Languages,
    categoryOps: Tags,
    systemSettings: Cog,
    activityLogs: History,
    roles: KeyRound,
    contentModules: Folders,
    emlak: Building,
    projects: FolderKanban,
    partners: Handshake,
    faqs: MessageCircleQuestion,
    blogs: Newspaper,
    team: UsersRound,
    cookiePolicy: Cookie,
    googleTranslate: Languages,
    instagramFeed: AtSign,
    facebookFeed: ThumbsUp,
    socialFeeds: Share2
};

const LangModuleWizardPage = () => {
    const { t } = useTranslation();
    const { languages, setLanguages } = useLanguages();

    const [activeTab, setActiveTab] = useState('module');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);

    const [visibility, setVisibility] = useState({});
    const [savedVisibility, setSavedVisibility] = useState({});

    const [savedLanguages, setSavedLanguages] = useState(null);

    const [expandedGroups, setExpandedGroups] = useState({});
    const [selectedQuickLang, setSelectedQuickLang] = useState('');
    const [flashCode, setFlashCode] = useState('');

    useEffect(() => {
        const loadSettings = async () => {
            try {
                const token = localStorage.getItem('authToken');
                const response = await api.get('/admin/settings', {
                    headers: { Authorization: `Bearer ${token}` }
                });

                const values = {};
                (response.data?.data?.siteSettings || []).forEach((item) => {
                    values[item.key_name] = item.key_value;
                });

                let parsedVisibility = {};
                try {
                    parsedVisibility = values[MODULE_VISIBILITY_KEY] ? JSON.parse(values[MODULE_VISIBILITY_KEY]) : {};
                } catch (parseError) {
                    console.error('Module visibility parse failed:', parseError);
                }
                setVisibility(parsedVisibility);
                setSavedVisibility(parsedVisibility);

                let parsedLanguages = [];
                try {
                    parsedLanguages = values[SITE_LANGUAGES_KEY] ? JSON.parse(values[SITE_LANGUAGES_KEY]) : [];
                } catch (parseError) {
                    console.error('Site languages parse failed:', parseError);
                }
                const nextLanguages = (Array.isArray(parsedLanguages) && parsedLanguages.length ? parsedLanguages : DEFAULT_LANGUAGES)
                    .map((lang) => ({ ...lang, flag: flagFor(lang) }));
                setLanguages(nextLanguages);
                setSavedLanguages(JSON.stringify(nextLanguages));
            } catch (error) {
                console.error('Wizard settings fetch failed:', error);
            } finally {
                setLoading(false);
            }
        };

        loadSettings();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const isEnabled = (key) => visibility[key] !== false;

    useEffect(() => {
        if (!showSuccess) return undefined;
        const timer = window.setTimeout(() => setShowSuccess(false), 1500);
        return () => window.clearTimeout(timer);
    }, [showSuccess]);

    useEffect(() => {
        if (!flashCode) return undefined;
        const timer = window.setTimeout(() => setFlashCode(''), 1400);
        return () => window.clearTimeout(timer);
    }, [flashCode]);

    const toggleModule = (key) => {
        setVisibility((prev) => ({ ...prev, [key]: prev[key] === false }));
    };

    const isGroupExpanded = (key) => expandedGroups[key] === true;

    const toggleGroupExpand = (key) => {
        setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const allKeys = navigation.flatMap((item) => [item.key, ...(item.children || []).map((child) => child.key)]);
    const activeCount = allKeys.filter((key) => isEnabled(key)).length;
    const passiveCount = allKeys.length - activeCount;

    const modulesDirty = useMemo(
        () => JSON.stringify(visibility) !== JSON.stringify(savedVisibility),
        [visibility, savedVisibility]
    );

    const languagesDirty = useMemo(() => {
        if (savedLanguages === null || !languages.length) return false;
        return JSON.stringify(languages) !== savedLanguages;
    }, [languages, savedLanguages]);

    const handleSaveModules = async () => {
        try {
            setSaving(true);
            const token = localStorage.getItem('authToken');
            await api.put('/admin/settings', {
                settings: [{
                    key_name: MODULE_VISIBILITY_KEY,
                    key_value: JSON.stringify(visibility),
                    group_name: 'general'
                }]
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setSavedVisibility(visibility);
            window.dispatchEvent(new CustomEvent('modules:visibility', { detail: visibility }));
            setShowSuccess(true);
        } catch (error) {
            console.error('Module visibility save failed:', error);
            toast.error('Ayarlar kaydedilirken bir hata oluştu.');
        } finally {
            setSaving(false);
        }
    };

    const discardModules = () => {
        setVisibility(savedVisibility);
    };

    const makeMainLanguage = (code) => {
        const target = languages.find((lang) => lang.code === code);
        setLanguages((prev) => prev.map((lang) => ({
            ...lang,
            isMain: lang.code === code,
            active: lang.code === code ? true : lang.active
        })));
        if (target && !target.isMain) toast.success(`${target.name} artık ana dil`);
    };

    const toggleLanguage = (code) => {
        setLanguages((prev) => prev.map((lang) => (
            lang.code === code ? { ...lang, active: lang.active === false } : lang
        )));
    };

    const removeLanguage = (code) => {
        const target = languages.find((lang) => lang.code === code);
        setLanguages((prev) => prev.filter((lang) => lang.code !== code));
        if (target) toast.info(`${target.name} listeden kaldırıldı. Kaydetmeyi unutmayın.`);
    };

    const addQuickLanguage = (option) => {
        if (languages.some((lang) => lang.code === option.code)) return;
        setLanguages((prev) => [...prev, { ...option, isMain: false, active: true }]);
        setFlashCode(option.code);
        toast.success(`${option.name} eklendi. Kalıcı olması için kaydedin.`);
    };

    const availableCommonLanguages = COMMON_LANGUAGES
        .filter((option) => !languages.some((lang) => lang.code === option.code))
        .slice(0, 6);

    const handleSaveLanguages = async () => {
        try {
            setSaving(true);

            let nextLanguages = languages;
            if (!nextLanguages.some((lang) => lang.isMain)) {
                nextLanguages = nextLanguages.map((lang, index) => ({
                    ...lang,
                    isMain: index === 0,
                    active: index === 0 ? true : lang.active
                }));
                setLanguages(nextLanguages);
            }
            nextLanguages = nextLanguages.map((lang) => (lang.isMain ? { ...lang, active: true } : lang));

            const token = localStorage.getItem('authToken');
            await api.put('/admin/settings', {
                settings: [{
                    key_name: SITE_LANGUAGES_KEY,
                    key_value: JSON.stringify(nextLanguages),
                    group_name: 'general'
                }]
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            setLanguages(nextLanguages);
            setSavedLanguages(JSON.stringify(nextLanguages));
            setShowSuccess(true);
        } catch (error) {
            console.error('Site languages save failed:', error);
            toast.error('Ayarlar kaydedilirken bir hata oluştu.');
        } finally {
            setSaving(false);
        }
    };

    const discardLanguages = () => {
        if (savedLanguages !== null) setLanguages(JSON.parse(savedLanguages));
    };

    const renderIcon = (key, size = 17) => {
        const Icon = MODULE_ICONS[key] || Box;
        return (
            <span className="module-icon-tile">
                <Icon size={size} />
            </span>
        );
    };

    const renderStatusBadge = (enabled) => (
        <span className={`module-status ${enabled ? 'on' : 'off'}`}>
            {enabled ? 'Aktif' : 'Pasif'}
        </span>
    );

    return (
        <div className="page">
            <h2 className="wizard-page-title">Dil &amp; Modül Sihirbazı</h2>

            <div className="card">
                <div className="wizard-toolbar">
                    <div className="wizard-radio-row" role="radiogroup" aria-label="Sihirbaz bölümü seçin">
                        {wizardTabs.map((tab) => (
                            <label key={tab.value} className="wizard-radio">
                                <input
                                    type="radio"
                                    name="wizard-tab"
                                    value={tab.value}
                                    checked={activeTab === tab.value}
                                    onChange={() => setActiveTab(tab.value)}
                                />
                                <span>{tab.label}</span>
                            </label>
                        ))}
                    </div>

                    {activeTab === 'module' && !loading && (
                        <div className="wizard-summary">
                            <span className="wizard-chip wizard-chip--on">{activeCount} aktif</span>
                            <span className="wizard-chip wizard-chip--off">{passiveCount} pasif</span>
                        </div>
                    )}
                </div>

                {activeTab === 'module' && (
                    <>
                        <p className="field-hint wizard-hint">
                            Aktif olan başlıklar panel menüsünde görünür, pasif olanlar gizlenir. Menüye yeni eklenen alanlar buraya otomatik düşer.
                        </p>

                        {loading ? (
                            <p className="field-hint" style={{ textAlign: 'center' }}>Yükleniyor...</p>
                        ) : (
                            <div className="module-wizard-grid">
                                {navigation.map((item) => (
                                    <div
                                        key={item.key}
                                        className={`module-panel${isEnabled(item.key) ? '' : ' module-panel--off'}`}
                                    >
                                        <div className="module-panel-head">
                                            {item.children ? (
                                                <button
                                                    type="button"
                                                    className={`module-main clickable${isGroupExpanded(item.key) ? ' open' : ''}`}
                                                    onClick={() => toggleGroupExpand(item.key)}
                                                    aria-expanded={isGroupExpanded(item.key)}
                                                >
                                                    {renderIcon(item.key)}
                                                    <span className="module-meta">
                                                        <span className="module-title">
                                                            {t(`nav.${item.key}`)}
                                                            <ChevronDown size={14} className="module-caret" />
                                                        </span>
                                                        <span className="module-desc">
                                                            {(item.children || []).filter((child) => isEnabled(child.key)).length}/{(item.children || []).length} alt modül aktif
                                                        </span>
                                                    </span>
                                                </button>
                                            ) : (
                                                <div className="module-main">
                                                    {renderIcon(item.key)}
                                                    <span className="module-meta">
                                                        <span className="module-title">{t(`nav.${item.key}`)}</span>
                                                        <span className="module-desc">{item.desc}</span>
                                                    </span>
                                                </div>
                                            )}

                                            {renderStatusBadge(isEnabled(item.key))}

                                            <button
                                                type="button"
                                                className={`toggle-switch ${isEnabled(item.key) ? 'on' : ''}`}
                                                onClick={() => toggleModule(item.key)}
                                                aria-label={`${t(`nav.${item.key}`)} modülünü ${isEnabled(item.key) ? 'pasifleştir' : 'aktifleştir'}`}
                                            >
                                                <span className="toggle-thumb" />
                                            </button>
                                        </div>

                                        {item.children && (
                                            <div className={`module-subwrap${isGroupExpanded(item.key) ? ' open' : ''}`}>
                                                <div className="module-sublist">
                                                    {item.children.map((child) => (
                                                        <div key={child.key} className={`module-subrow${isEnabled(child.key) ? '' : ' off'}`}>
                                                            {renderIcon(child.key, 15)}
                                                            <span className="module-submeta">
                                                                <span className="module-subtitle">{t(`nav.${child.key}`)}</span>
                                                                <span className="module-desc">{child.desc}</span>
                                                            </span>
                                                            {renderStatusBadge(isEnabled(child.key))}
                                                            <button
                                                                type="button"
                                                                className={`toggle-switch ${isEnabled(child.key) ? 'on' : ''}`}
                                                                onClick={() => toggleModule(child.key)}
                                                                aria-label={`${t(`nav.${child.key}`)} modülünü ${isEnabled(child.key) ? 'pasifleştir' : 'aktifleştir'}`}
                                                            >
                                                                <span className="toggle-thumb" />
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}

                {activeTab === 'language' && (
                    <div className="language-manager">
                        <div className="card language-list-card">
                            <div className="lang-card-head">
                                <h4 className="settings-subheading"><Languages size={14} /> Site Dilleri</h4>
                                <span className="lang-count-chip">{languages.length} dil</span>
                            </div>
                            <p className="field-hint">
                                Ana dil sitenin varsayılan dilidir; diğer diller aktif edildiğinde içerik çeviri alanları panelde görünür.
                            </p>
                            <div className="language-list">
                                {(languages.length ? languages : DEFAULT_LANGUAGES).map((lang) => (
                                    <div
                                        key={lang.code}
                                        className={`language-row${lang.active === false ? ' off' : ''}${lang.isMain ? ' is-main' : ''}${lang.code === flashCode ? ' flash' : ''}`}
                                    >
                                        <span className="language-flag"><Flag lang={lang} /></span>
                                        <div className="language-meta">
                                            <span className="module-subtitle">
                                                {lang.name}
                                                {lang.isMain && (
                                                    <span className="main-lang-badge"><Star size={11} /> Ana Dil</span>
                                                )}
                                            </span>
                                            <span className="module-desc">
                                                {lang.active === false ? 'Pasif — çeviri alanları gizli' : 'Aktif'}
                                            </span>
                                        </div>
                                        {!lang.isMain && (
                                            <button
                                                type="button"
                                                className="lang-make-main"
                                                onClick={() => makeMainLanguage(lang.code)}
                                                title="Ana dil yap"
                                            >
                                                <Star size={13} />
                                                Ana Yap
                                            </button>
                                        )}
                                        {renderStatusBadge(lang.active !== false)}
                                        <button
                                            type="button"
                                            className={`toggle-switch ${lang.active !== false ? 'on' : ''}`}
                                            onClick={() => toggleLanguage(lang.code)}
                                            disabled={lang.isMain}
                                            title={lang.isMain ? 'Ana dil pasife alınamaz' : undefined}
                                            aria-label={`${lang.name} dilini ${lang.active !== false ? 'pasifleştir' : 'aktifleştir'}`}
                                        >
                                            <span className="toggle-thumb" />
                                        </button>
                                        {!lang.isMain && (
                                            <button
                                                type="button"
                                                className="language-delete"
                                                onClick={() => removeLanguage(lang.code)}
                                                aria-label={`${lang.name} dilini kaldır`}
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="card language-quick-card">
                                <h4 className="settings-subheading"><Zap size={14} /> Hızlı Ekleme</h4>
                            {availableCommonLanguages.length ? (
                                <div className="quick-lang-grid">
                                    {availableCommonLanguages.map((option) => (
                                        <button
                                            key={option.code}
                                            type="button"
                                            className="quick-lang-btn"
                                            onClick={() => addQuickLanguage(option)}
                                        >
                                            <span className="quick-lang-flag"><Flag lang={option.code} size="sm" /></span>
                                            <span>{option.name}</span>
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <p className="field-hint">Tüm hazır diller ekli.</p>
                            )}
                        </div>

                        <div className="language-side-col">
                            <div className="card language-select-card">
                                <h4 className="settings-subheading"><Globe2 size={14} /> Tüm Diller</h4>
                                <p className="field-hint">Listeden bir dil seçip ekleyebilirsiniz.</p>
                                <div className="quick-lang-select-row">
                                    <select
                                        value={selectedQuickLang}
                                        onChange={(e) => setSelectedQuickLang(e.target.value)}
                                        aria-label="Eklenecek dili seçin"
                                    >
                                        <option value="">Dil seçin...</option>
                                        {FULL_LANGUAGES
                                            .slice()
                                            .sort((a, b) => a.name.localeCompare(b.name, 'tr'))
                                            .map((option) => {
                                                const added = languages.some((lang) => lang.code === option.code);
                                                return (
                                                    <option key={option.code} value={option.code} disabled={added}>
                                                        {option.name}{added ? ' (ekli)' : ''}
                                                    </option>
                                                );
                                            })}
                                    </select>
                                    <button
                                        type="button"
                                        className="btn btn-primary btn-sm"
                                        disabled={!selectedQuickLang}
                                        onClick={() => {
                                            const option = FULL_LANGUAGES.find((item) => item.code === selectedQuickLang);
                                            if (option) {
                                                addQuickLanguage(option);
                                                setSelectedQuickLang('');
                                            }
                                        }}
                                    >
                                        <Plus size={15} />
                                        Ekle
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {activeTab === 'module' && (
                <FloatingSaveBar
                    visible={modulesDirty}
                    saving={saving}
                    onSave={handleSaveModules}
                    onDiscard={discardModules}
                />
            )}

            {activeTab === 'language' && (
                <FloatingSaveBar
                    visible={languagesDirty}
                    saving={saving}
                    onSave={handleSaveLanguages}
                    onDiscard={discardLanguages}
                />
            )}

            <SaveSuccessModal visible={showSuccess} />
        </div>
    );
};

export default LangModuleWizardPage;
