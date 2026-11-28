import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
    BarChart3,
    Bell,
    Building2,
    Check,
    ExternalLink,
    FileText,
    Globe,
    Images,
    Layers,
    Loader2,
    MessageCircleQuestion,
    Newspaper,
    Smartphone,
    Trash2,
    UsersRound,
    Wallet,
    Wrench
} from 'lucide-react';
import api from '../services/api';
import FloatingSaveBar from './FloatingSaveBar';
import SaveSuccessModal from './SaveSuccessModal';

const tabs = [
    { key: 'hero', label: 'Hero & Marka' },
    { key: 'stats', label: 'İstatistikler' },
    { key: 'features', label: 'Özellikler' },
    { key: 'how', label: 'Nasıl Çalışır' },
    { key: 'pricing', label: 'Paketler' },
    { key: 'contact', label: 'CTA & İletişim' },
    { key: 'seo', label: 'SEO & Tema' }
];

const FEATURE_ICONS = [
    { value: 'building', label: 'Bina', Icon: Building2 },
    { value: 'file', label: 'Sözleşme', Icon: FileText },
    { value: 'wallet', label: 'Tahsilat', Icon: Wallet },
    { value: 'wrench', label: 'Bakım', Icon: Wrench },
    { value: 'chart', label: 'Rapor', Icon: BarChart3 },
    { value: 'users', label: 'Ekip', Icon: UsersRound },
    { value: 'bell', label: 'Bildirim', Icon: Bell },
    { value: 'smartphone', label: 'Mobil', Icon: Smartphone }
];

const fallbackLanding = {
    brand: { name: 'Salify', suffix: 'PMS', tagline: 'Emlak Yönetim Yazılımı' },
    hero: {
        badge: '',
        title: '',
        titleAccent: '',
        description: '',
        primaryCta: 'Ücretsiz Dene',
        secondaryCta: 'Demo Talep Et',
        note: '',
        trust: []
    },
    stats: [],
    features: { title: '', subtitle: '', items: [] },
    how: { title: '', subtitle: '', steps: [] },
    pricing: { title: '', subtitle: '', plans: [] },
    faq: { title: '', subtitle: '' },
    cta: { title: '', description: '', primary: '', secondary: '' },
    contact: { title: '', subtitle: '', email: '', phone: '', address: '' },
    footer: { description: '', copyright: '', credit: '' }
};

const safeJson = (value, fallback) => {
    if (value === null || value === undefined || value === '') return fallback;
    if (typeof value === 'object') return value;
    try {
        const parsed = JSON.parse(value);
        return parsed === null ? fallback : parsed;
    } catch (error) {
        return fallback;
    }
};

const mergeLanding = (saved) => {
    const source = saved && typeof saved === 'object' ? saved : {};
    return {
        ...fallbackLanding,
        ...source,
        brand: { ...fallbackLanding.brand, ...(source.brand || {}) },
        hero: { ...fallbackLanding.hero, ...(source.hero || {}) },
        features: { ...fallbackLanding.features, ...(source.features || {}) },
        how: { ...fallbackLanding.how, ...(source.how || {}) },
        pricing: { ...fallbackLanding.pricing, ...(source.pricing || {}) },
        faq: { ...fallbackLanding.faq, ...(source.faq || {}) },
        cta: { ...fallbackLanding.cta, ...(source.cta || {}) },
        contact: { ...fallbackLanding.contact, ...(source.contact || {}) },
        footer: { ...fallbackLanding.footer, ...(source.footer || {}) }
    };
};

const LandingEditor = () => {
    const [activeTab, setActiveTab] = useState('hero');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [landing, setLanding] = useState(fallbackLanding);
    const [savedLanding, setSavedLanding] = useState(fallbackLanding);
    const [general, setGeneral] = useState({
        site_title: '',
        site_description: '',
        site_slogan: '',
        keywords: '',
        theme_primary_color: '#6366f1',
        theme_secondary_color: '#06b6d4',
        font_family: 'Plus Jakarta Sans'
    });
    const [savedGeneral, setSavedGeneral] = useState(null);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            try {
                const res = await api.get('/admin/settings');
                if (cancelled) return;
                const values = {};
                (res.data?.data?.siteSettings || []).forEach((item) => {
                    values[item.key_name] = item.key_value;
                });

                const nextLanding = mergeLanding(safeJson(values.landing_content, null));
                setLanding(nextLanding);
                setSavedLanding(nextLanding);

                const nextGeneral = {
                    site_title: values.site_title || '',
                    site_description: values.site_description || '',
                    site_slogan: values.site_slogan || '',
                    keywords: values.keywords || '',
                    theme_primary_color: values.theme_primary_color || '#6366f1',
                    theme_secondary_color: values.theme_secondary_color || '#06b6d4',
                    font_family: values.font_family || 'Plus Jakarta Sans'
                };
                setGeneral(nextGeneral);
                setSavedGeneral(nextGeneral);
            } catch (error) {
                toast.error('Web sitesi ayarları yüklenemedi.');
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        load();
        return () => { cancelled = true; };
    }, []);

    useEffect(() => {
        if (!showSuccess) return undefined;
        const timer = window.setTimeout(() => setShowSuccess(false), 1600);
        return () => window.clearTimeout(timer);
    }, [showSuccess]);

    const dirty = useMemo(() => {
        if (!savedGeneral) return false;
        return JSON.stringify(landing) !== JSON.stringify(savedLanding)
            || JSON.stringify(general) !== JSON.stringify(savedGeneral);
    }, [landing, savedLanding, general, savedGeneral]);

    const setPath = (path, value) => {
        setLanding((prev) => {
            const clone = JSON.parse(JSON.stringify(prev));
            const keys = path.split('.');
            let cursor = clone;
            for (let i = 0; i < keys.length - 1; i += 1) {
                cursor = cursor[keys[i]];
            }
            cursor[keys[keys.length - 1]] = value;
            return clone;
        });
    };

    const setArrayItem = (path, index, key, value) => {
        setLanding((prev) => {
            const clone = JSON.parse(JSON.stringify(prev));
            const keys = path.split('.');
            let cursor = clone;
            for (let i = 0; i < keys.length; i += 1) {
                cursor = cursor[keys[i]];
            }
            cursor[index] = { ...cursor[index], [key]: value };
            return clone;
        });
    };

    const addArrayItem = (path, item) => {
        setLanding((prev) => {
            const clone = JSON.parse(JSON.stringify(prev));
            const keys = path.split('.');
            let cursor = clone;
            for (let i = 0; i < keys.length; i += 1) {
                cursor = cursor[keys[i]];
            }
            cursor.push(item);
            return clone;
        });
    };

    const removeArrayItem = (path, index) => {
        setLanding((prev) => {
            const clone = JSON.parse(JSON.stringify(prev));
            const keys = path.split('.');
            let cursor = clone;
            for (let i = 0; i < keys.length; i += 1) {
                cursor = cursor[keys[i]];
            }
            cursor.splice(index, 1);
            return clone;
        });
    };

    const save = async () => {
        setSaving(true);
        try {
            const settings = [
                { key_name: 'landing_content', key_value: JSON.stringify(landing), group_name: 'content' },
                ...Object.entries(general).map(([key, value]) => ({
                    key_name: key,
                    key_value: String(value ?? ''),
                    group_name: 'general'
                }))
            ];
            await api.put('/admin/settings', { settings });
            setSavedLanding(landing);
            setSavedGeneral(general);
            setShowSuccess(true);
            toast.success('Web sitesi içeriği kaydedildi.');
        } catch (error) {
            toast.error(error?.response?.data?.message || 'Kaydetme sırasında hata oluştu.');
        } finally {
            setSaving(false);
        }
    };

    const discard = () => {
        setLanding(savedLanding);
        if (savedGeneral) setGeneral(savedGeneral);
    };

    const hero = landing.hero || fallbackLanding.hero;
    const stats = Array.isArray(landing.stats) ? landing.stats : [];
    const features = landing.features || fallbackLanding.features;
    const how = landing.how || fallbackLanding.how;
    const pricing = landing.pricing || fallbackLanding.pricing;
    const contact = landing.contact || fallbackLanding.contact;
    const cta = landing.cta || fallbackLanding.cta;
    const footer = landing.footer || fallbackLanding.footer;

    const summary = [
        { label: 'İstatistik', value: stats.length, icon: BarChart3 },
        { label: 'Özellik', value: (features.items || []).length, icon: Layers },
        { label: 'Adım', value: (how.steps || []).length, icon: FileText },
        { label: 'Paket', value: (pricing.plans || []).length, icon: Wallet }
    ];

    const quickLinks = [
        { to: '/admin/moduller/emlak', label: 'Portföy', icon: Building2 },
        { to: '/admin/gallery', label: 'Galeri', icon: Images },
        { to: '/admin/moduller/ekip', label: 'Ekip', icon: UsersRound },
        { to: '/admin/moduller/blog', label: 'Blog', icon: Newspaper },
        { to: '/admin/moduller/sss', label: 'SSS', icon: MessageCircleQuestion }
    ];

    const renderIconButton = (onClick, label) => (
        <button type="button" className="btn btn-ghost btn-sm website-icon-btn" onClick={onClick} aria-label={label} title={label}>
            <Trash2 size={14} />
        </button>
    );

    if (loading) {
        return (
            <div className="website-loading">
                <Loader2 size={18} className="spin" /> Yükleniyor...
            </div>
        );
    }

    return (
        <div className="website-editor">
            <div className="website-editor-head">
                <div>
                    <h3 className="website-editor-title"><Globe size={17} /> Landing sayfası</h3>
                    <p className="field-hint">
                        Ana sayfa içeriğini yönetin. Kaydettiğinizde <strong>http://localhost:3010</strong> adresinde anında güncellenir.
                    </p>
                </div>
                <a className="btn btn-ghost btn-sm" href="http://localhost:3010" target="_blank" rel="noreferrer">
                    <ExternalLink size={14} /> Siteyi Aç
                </a>
            </div>

            <div className="website-summary">
                {summary.map((item) => {
                    const Icon = item.icon;
                    return (
                        <div className="website-summary-card" key={item.label}>
                            <span className="website-summary-icon"><Icon size={15} /></span>
                            <div>
                                <strong>{item.value}</strong>
                                <span>{item.label}</span>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="website-quick-links">
                <span>Bağlı içerik:</span>
                {quickLinks.map((link) => {
                    const Icon = link.icon;
                    return (
                        <Link key={link.to} to={link.to}>
                            <Icon size={13} /> {link.label}
                        </Link>
                    );
                })}
            </div>

            <div className="website-tabs">
                {tabs.map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        className={`website-tab${activeTab === tab.key ? ' active' : ''}`}
                        onClick={() => setActiveTab(tab.key)}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {activeTab === 'hero' && (
                <div className="card website-section">
                    <h3 className="settings-subheading">Marka</h3>
                    <div className="settings-fields website-grid-3">
                        <label><span>Marka adı</span><input value={landing.brand?.name || ''} onChange={(e) => setPath('brand.name', e.target.value)} /></label>
                        <label><span>Marka eki</span><input value={landing.brand?.suffix || ''} onChange={(e) => setPath('brand.suffix', e.target.value)} /></label>
                        <label><span>Slogan</span><input value={landing.brand?.tagline || ''} onChange={(e) => setPath('brand.tagline', e.target.value)} /></label>
                    </div>

                    <h3 className="settings-subheading">Hero alanı</h3>
                    <div className="settings-fields website-grid-2">
                        <label><span>Rozet metni</span><input value={hero.badge || ''} onChange={(e) => setPath('hero.badge', e.target.value)} /></label>
                        <label><span>Vurgulu başlık</span><input value={hero.titleAccent || ''} onChange={(e) => setPath('hero.titleAccent', e.target.value)} /></label>
                        <label className="website-span-2"><span>Başlık</span><input value={hero.title || ''} onChange={(e) => setPath('hero.title', e.target.value)} /></label>
                        <label className="website-span-2"><span>Açıklama</span><textarea rows={3} value={hero.description || ''} onChange={(e) => setPath('hero.description', e.target.value)} /></label>
                        <label><span>Birincil buton</span><input value={hero.primaryCta || ''} onChange={(e) => setPath('hero.primaryCta', e.target.value)} /></label>
                        <label><span>İkincil buton</span><input value={hero.secondaryCta || ''} onChange={(e) => setPath('hero.secondaryCta', e.target.value)} /></label>
                        <label className="website-span-2"><span>Alt not</span><input value={hero.note || ''} onChange={(e) => setPath('hero.note', e.target.value)} /></label>
                    </div>

                    <div className="website-section-head">
                        <h3 className="settings-subheading">Güven istatistikleri</h3>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => addArrayItem('hero.trust', { value: 0, suffix: '+', label: 'Yeni' })}>+ Ekle</button>
                    </div>
                    <div className="website-array">
                        {(hero.trust || []).map((item, index) => (
                            <div className="website-array-row" key={`trust-${index}`}>
                                <input value={item.value ?? ''} onChange={(e) => setArrayItem('hero.trust', index, 'value', e.target.value)} placeholder="Değer" />
                                <input value={item.suffix || ''} onChange={(e) => setArrayItem('hero.trust', index, 'suffix', e.target.value)} placeholder="Sonek" />
                                <input value={item.label || ''} onChange={(e) => setArrayItem('hero.trust', index, 'label', e.target.value)} placeholder="Etiket" />
                                {renderIconButton(() => removeArrayItem('hero.trust', index), 'Kaldır')}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'stats' && (
                <div className="card website-section">
                    <div className="website-section-head">
                        <h3 className="settings-subheading">Rakamlarla Salify</h3>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => addArrayItem('stats', { value: 0, suffix: '+', label: 'Yeni', decimals: 0 })}>+ Ekle</button>
                    </div>
                    <p className="field-hint">Animasyonlu sayaçlar için değer, sonek ve etiket girin.</p>
                    <div className="website-array">
                        {stats.map((item, index) => (
                            <div className="website-array-row website-array-row--stat" key={`stat-${index}`}>
                                <input value={item.value ?? ''} onChange={(e) => setArrayItem('stats', index, 'value', e.target.value)} placeholder="Değer (örn. 42580)" />
                                <input value={item.suffix || ''} onChange={(e) => setArrayItem('stats', index, 'suffix', e.target.value)} placeholder="Sonek (örn. +)" />
                                <input value={item.label || ''} onChange={(e) => setArrayItem('stats', index, 'label', e.target.value)} placeholder="Etiket" />
                                <input type="number" value={item.decimals ?? 0} onChange={(e) => setArrayItem('stats', index, 'decimals', Number(e.target.value))} placeholder="Ondalık" />
                                {renderIconButton(() => removeArrayItem('stats', index), 'Kaldır')}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'features' && (
                <div className="card website-section">
                    <h3 className="settings-subheading">Bölüm başlığı</h3>
                    <div className="settings-fields website-grid-2">
                        <label><span>Başlık</span><input value={features.title || ''} onChange={(e) => setPath('features.title', e.target.value)} /></label>
                        <label><span>Alt başlık</span><input value={features.subtitle || ''} onChange={(e) => setPath('features.subtitle', e.target.value)} /></label>
                    </div>

                    <div className="website-section-head">
                        <h3 className="settings-subheading">Özellik kartları</h3>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => addArrayItem('features.items', { icon: 'building', title: 'Yeni özellik', text: '' })}>+ Ekle</button>
                    </div>
                    <div className="website-array">
                        {(features.items || []).map((item, index) => (
                            <div className="website-feature-card" key={`feature-${index}`}>
                                <div className="website-array-row website-array-row--3">
                                    <select value={item.icon || 'building'} onChange={(e) => setArrayItem('features.items', index, 'icon', e.target.value)}>
                                        {FEATURE_ICONS.map((icon) => (
                                            <option key={icon.value} value={icon.value}>{icon.label}</option>
                                        ))}
                                    </select>
                                    <input value={item.title || ''} onChange={(e) => setArrayItem('features.items', index, 'title', e.target.value)} placeholder="Başlık" />
                                    {renderIconButton(() => removeArrayItem('features.items', index), 'Kaldır')}
                                </div>
                                <textarea rows={2} value={item.text || ''} onChange={(e) => setArrayItem('features.items', index, 'text', e.target.value)} placeholder="Açıklama" />
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'how' && (
                <div className="card website-section">
                    <h3 className="settings-subheading">Bölüm başlığı</h3>
                    <div className="settings-fields website-grid-2">
                        <label><span>Başlık</span><input value={how.title || ''} onChange={(e) => setPath('how.title', e.target.value)} /></label>
                        <label><span>Alt başlık</span><input value={how.subtitle || ''} onChange={(e) => setPath('how.subtitle', e.target.value)} /></label>
                    </div>

                    <div className="website-section-head">
                        <h3 className="settings-subheading">Adımlar</h3>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => addArrayItem('how.steps', { title: 'Yeni adım', text: '' })}>+ Ekle</button>
                    </div>
                    <div className="website-array">
                        {(how.steps || []).map((item, index) => (
                            <div className="website-feature-card" key={`step-${index}`}>
                                <div className="website-array-row website-array-row--2">
                                    <input value={item.title || ''} onChange={(e) => setArrayItem('how.steps', index, 'title', e.target.value)} placeholder="Adım başlığı" />
                                    {renderIconButton(() => removeArrayItem('how.steps', index), 'Kaldır')}
                                </div>
                                <textarea rows={2} value={item.text || ''} onChange={(e) => setArrayItem('how.steps', index, 'text', e.target.value)} placeholder="Adım açıklaması" />
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'pricing' && (
                <div className="card website-section">
                    <h3 className="settings-subheading">Bölüm başlığı</h3>
                    <div className="settings-fields website-grid-2">
                        <label><span>Başlık</span><input value={pricing.title || ''} onChange={(e) => setPath('pricing.title', e.target.value)} /></label>
                        <label><span>Alt başlık</span><input value={pricing.subtitle || ''} onChange={(e) => setPath('pricing.subtitle', e.target.value)} /></label>
                    </div>

                    <div className="website-section-head">
                        <h3 className="settings-subheading">Paketler</h3>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => addArrayItem('pricing.plans', { name: 'Yeni Paket', price: '₺0', period: '/ay', description: '', features: [], cta: 'Başla', popular: false })}>+ Ekle</button>
                    </div>
                    <div className="website-array">
                        {(pricing.plans || []).map((plan, index) => (
                            <div className="website-feature-card" key={`plan-${index}`}>
                                <div className="website-array-row website-array-row--4">
                                    <input value={plan.name || ''} onChange={(e) => setArrayItem('pricing.plans', index, 'name', e.target.value)} placeholder="Paket adı" />
                                    <input value={plan.price || ''} onChange={(e) => setArrayItem('pricing.plans', index, 'price', e.target.value)} placeholder="Fiyat" />
                                    <input value={plan.period || ''} onChange={(e) => setArrayItem('pricing.plans', index, 'period', e.target.value)} placeholder="Dönem" />
                                    {renderIconButton(() => removeArrayItem('pricing.plans', index), 'Kaldır')}
                                </div>
                                <input value={plan.description || ''} onChange={(e) => setArrayItem('pricing.plans', index, 'description', e.target.value)} placeholder="Açıklama" />
                                <textarea
                                    rows={4}
                                    value={(plan.features || []).join('\n')}
                                    onChange={(e) => setArrayItem('pricing.plans', index, 'features', e.target.value.split('\n').map((line) => line.trim()).filter(Boolean))}
                                    placeholder="Her satıra bir özellik"
                                />
                                <label className="website-inline-check">
                                    <input type="checkbox" checked={Boolean(plan.popular)} onChange={(e) => setArrayItem('pricing.plans', index, 'popular', e.target.checked)} />
                                    <span><Check size={13} /> Popüler paket</span>
                                </label>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'contact' && (
                <div className="card website-section">
                    <h3 className="settings-subheading">CTA alanı</h3>
                    <div className="settings-fields website-grid-2">
                        <label><span>Başlık</span><input value={cta.title || ''} onChange={(e) => setPath('cta.title', e.target.value)} /></label>
                        <label><span>Birincil buton</span><input value={cta.primary || ''} onChange={(e) => setPath('cta.primary', e.target.value)} /></label>
                        <label className="website-span-2"><span>Açıklama</span><textarea rows={2} value={cta.description || ''} onChange={(e) => setPath('cta.description', e.target.value)} /></label>
                        <label><span>İkincil buton</span><input value={cta.secondary || ''} onChange={(e) => setPath('cta.secondary', e.target.value)} /></label>
                    </div>

                    <h3 className="settings-subheading">İletişim</h3>
                    <div className="settings-fields website-grid-2">
                        <label><span>Başlık</span><input value={contact.title || ''} onChange={(e) => setPath('contact.title', e.target.value)} /></label>
                        <label><span>Alt başlık</span><input value={contact.subtitle || ''} onChange={(e) => setPath('contact.subtitle', e.target.value)} /></label>
                        <label><span>E-posta</span><input value={contact.email || ''} onChange={(e) => setPath('contact.email', e.target.value)} /></label>
                        <label><span>Telefon</span><input value={contact.phone || ''} onChange={(e) => setPath('contact.phone', e.target.value)} /></label>
                        <label className="website-span-2"><span>Adres</span><input value={contact.address || ''} onChange={(e) => setPath('contact.address', e.target.value)} /></label>
                    </div>

                    <h3 className="settings-subheading">Footer</h3>
                    <div className="settings-fields website-grid-2">
                        <label className="website-span-2"><span>Açıklama</span><textarea rows={2} value={footer.description || ''} onChange={(e) => setPath('footer.description', e.target.value)} /></label>
                        <label><span>Copyright</span><input value={footer.copyright || ''} onChange={(e) => setPath('footer.copyright', e.target.value)} /></label>
                        <label><span>Alt metin</span><input value={footer.credit || ''} onChange={(e) => setPath('footer.credit', e.target.value)} /></label>
                    </div>
                </div>
            )}

            {activeTab === 'seo' && (
                <div className="card website-section">
                    <h3 className="settings-subheading">SEO ve tema</h3>
                    <div className="settings-fields website-grid-2">
                        <label><span>Site başlığı</span><input value={general.site_title} onChange={(e) => setGeneral((prev) => ({ ...prev, site_title: e.target.value }))} /></label>
                        <label><span>Slogan</span><input value={general.site_slogan} onChange={(e) => setGeneral((prev) => ({ ...prev, site_slogan: e.target.value }))} /></label>
                        <label className="website-span-2"><span>Açıklama</span><textarea rows={2} value={general.site_description} onChange={(e) => setGeneral((prev) => ({ ...prev, site_description: e.target.value }))} /></label>
                        <label className="website-span-2"><span>Anahtar kelimeler</span><input value={general.keywords} onChange={(e) => setGeneral((prev) => ({ ...prev, keywords: e.target.value }))} /></label>
                        <label><span>Ana renk</span><input type="color" value={general.theme_primary_color} onChange={(e) => setGeneral((prev) => ({ ...prev, theme_primary_color: e.target.value }))} /></label>
                        <label><span>İkincil renk</span><input type="color" value={general.theme_secondary_color} onChange={(e) => setGeneral((prev) => ({ ...prev, theme_secondary_color: e.target.value }))} /></label>
                        <label><span>Yazı tipi</span>
                            <select value={general.font_family} onChange={(e) => setGeneral((prev) => ({ ...prev, font_family: e.target.value }))}>
                                <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                                <option value="Inter">Inter</option>
                                <option value="Poppins">Poppins</option>
                                <option value="Manrope">Manrope</option>
                            </select>
                        </label>
                    </div>
                    <p className="field-hint" style={{ marginTop: 12 }}>
                        Portföy, blog, ekip, SSS ve galeri içerikleri ilgili modüllerden yönetilir ve siteye otomatik yansır.
                    </p>
                </div>
            )}

            <FloatingSaveBar visible={dirty} saving={saving} onSave={save} onDiscard={discard} />
            <SaveSuccessModal visible={showSuccess} />
        </div>
    );
};

export default LandingEditor;
