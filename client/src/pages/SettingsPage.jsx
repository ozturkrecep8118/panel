import { useEffect, useMemo, useRef, useState } from 'react';
import {
    FaInstagram,
    FaFacebookF,
    FaXTwitter,
    FaLinkedinIn,
    FaYoutube,
    FaTiktok,
    FaPinterestP,
    FaGithub,
    FaWhatsapp,
    FaTelegram,
    FaThreads,
    FaBehance,
    FaGlobe
} from 'react-icons/fa6';
import { GripVertical, Trash2, ChevronDown, Plus, Mail } from 'lucide-react';
import api, { resolveAssetUrl } from '../services/api';
import { applyTheme, normalizeHexColor } from '../utils/theme';
import FloatingSaveBar from '../components/FloatingSaveBar';
import SaveSuccessModal from '../components/SaveSuccessModal';
import TranslationInputs from '../components/TranslationInputs';
import { useConfirm } from '../components/ConfirmModal';

const tabs = ['site', 'social', 'forms', 'custom'];

const defaultGeneral = {
    site_title: '',
    site_description: '',
    site_slogan: '',
    keywords: '',
    google_indexing: true,
    maintenance_mode: false,
    logo_light: '',
    logo_dark: '',
    favicon: '',
    theme_primary_color: '',
    theme_secondary_color: '',
    font_family: 'Inter'
};

const defaultFormDraft = {
    id: null,
    form_name: '',
    form_code: '',
    to_email: '',
    cc: '',
    bcc: '',
    sender_name: ''
};

const defaultCustomCode = {
    google_tracking_code: '',
    footer_custom_code: ''
};

const defaultThemeColors = {
    primary: '#4f46e5',
    secondary: '#10b981'
};

const isHexColor = (value) => normalizeHexColor(value, '') !== '';

const defaultSocialDraft = { id: null, platform: '', url: '', sort_order: 1, status: 1 };
const cloneSocialMedia = (items = []) => (items || []).map((item) => ({ ...item }));
const parseKeywords = (value = '') => String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const socialPlatformOptions = [
    { value: 'instagram', label: 'Instagram', icon: FaInstagram },
    { value: 'facebook', label: 'Facebook', icon: FaFacebookF },
    { value: 'x', label: 'X (Twitter)', icon: FaXTwitter },
    { value: 'linkedin', label: 'LinkedIn', icon: FaLinkedinIn },
    { value: 'youtube', label: 'YouTube', icon: FaYoutube },
    { value: 'tiktok', label: 'TikTok', icon: FaTiktok },
    { value: 'pinterest', label: 'Pinterest', icon: FaPinterestP },
    { value: 'github', label: 'GitHub', icon: FaGithub },
    { value: 'whatsapp', label: 'WhatsApp', icon: FaWhatsapp },
    { value: 'telegram', label: 'Telegram', icon: FaTelegram },
    { value: 'threads', label: 'Threads', icon: FaThreads },
    { value: 'behance', label: 'Behance', icon: FaBehance },
    { value: 'website', label: 'Web Site', icon: FaGlobe }
];

const normalizeSocialPlatform = (platform = '') => {
    const cleaned = String(platform || '').trim().toLowerCase();
    if (!cleaned) return 'website';
    if (cleaned === 'twitter' || cleaned === 'x-twitter' || cleaned === 'x') return 'x';
    return cleaned;
};

const getSocialPlatformOption = (platform = '') => {
    const normalized = normalizeSocialPlatform(platform);
    return socialPlatformOptions.find((option) => option.value === normalized) || socialPlatformOptions[socialPlatformOptions.length - 1];
};

const getSocialPlatformIcon = (platform = '') => {
    const Icon = getSocialPlatformOption(platform).icon;
    return Icon || FaGlobe;
};

const buildSocialProfileUrl = (platform = '', value = '') => {
    const rawValue = String(value || '').trim();
    if (!rawValue) return '';
    if (/^https:\/\//i.test(rawValue)) return rawValue;

    const normalized = normalizeSocialPlatform(platform);
    const handle = rawValue.replace(/^@/, '').replace(/^\/+/, '');

    const urlMap = {
        instagram: `https://instagram.com/${handle}`,
        facebook: `https://facebook.com/${handle}`,
        x: `https://x.com/${handle}`,
        linkedin: `https://linkedin.com/in/${handle}`,
        youtube: `https://youtube.com/@${handle}`,
        tiktok: `https://www.tiktok.com/@${handle}`,
        pinterest: `https://pinterest.com/${handle}`,
        github: `https://github.com/${handle}`,
        whatsapp: `https://wa.me/${handle}`,
        telegram: `https://t.me/${handle}`,
        threads: `https://www.threads.net/@${handle}`,
        behance: `https://www.behance.net/${handle}`,
        website: `https://${handle}`
    };

    return urlMap[normalized] || rawValue;
};

const reorderSocialMediaList = (items = []) => {
    const cloned = cloneSocialMedia(items)
        .map((item) => ({
            ...item,
            sort_order: Number(item.sort_order) || 1
        }))
        .sort((a, b) => (Number(a.sort_order) || 1) - (Number(b.sort_order) || 1) || Number(a.id || 0) - Number(b.id || 0))
        .map((item, index) => ({
            ...item,
            sort_order: index + 1
        }));

    return cloned;
};

const SettingsPage = () => {
    const [activeTab, setActiveTab] = useState('site');
    const [settings, setSettings] = useState({ siteSettings: [], socialMedia: [], formSettings: [] });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [general, setGeneral] = useState(defaultGeneral);
    const [translations, setTranslations] = useState({});
    const [socialMedia, setSocialMedia] = useState([]);
    const [socialDraft, setSocialDraft] = useState(defaultSocialDraft);
    const [customCode, setCustomCode] = useState(defaultCustomCode);
    const [formDraft, setFormDraft] = useState(defaultFormDraft);
    const [keywordInput, setKeywordInput] = useState('');
    const [formMailConfig, setFormMailConfig] = useState({
        contact_form: '',
        hr_form: '',
        quote_form: ''
    });
    const [savedState, setSavedState] = useState({
        general: defaultGeneral,
        customCode: defaultCustomCode,
        socialMedia: [],
        socialDraft: defaultSocialDraft,
        formDraft: defaultFormDraft,
        formMailConfig: {
            contact_form: '',
            hr_form: '',
            quote_form: ''
        }
    });
    const [showSuccess, setShowSuccess] = useState(false);
    const [draggedSocialId, setDraggedSocialId] = useState(null);
    const [socialFormPlatform, setSocialFormPlatform] = useState('instagram');
    const [socialFormValue, setSocialFormValue] = useState('');
    const [socialSelectorOpen, setSocialSelectorOpen] = useState(false);
    const platformPickerRef = useRef(null);
    const { confirm } = useConfirm();
    const isDirtyRef = useRef(false);
    const generalRef = useRef(defaultGeneral);
    const translationsRef = useRef({});
    const customCodeRef = useRef(defaultCustomCode);
    const savedThemeRef = useRef({
        primary: defaultThemeColors.primary,
        secondary: defaultThemeColors.secondary,
        fontFamily: 'Inter'
    });
    const socialMediaRef = useRef([]);
    const formDraftRef = useRef(defaultFormDraft);

    useEffect(() => {
        generalRef.current = general;
    }, [general]);

    useEffect(() => {
        translationsRef.current = translations;
    }, [translations]);

    useEffect(() => {
        customCodeRef.current = customCode;
    }, [customCode]);

    useEffect(() => {
        socialMediaRef.current = socialMedia;
    }, [socialMedia]);

    useEffect(() => {
        formDraftRef.current = formDraft;
    }, [formDraft]);

    const isDirty = useMemo(() => (
        JSON.stringify(general) !== JSON.stringify(savedState.general) ||
        JSON.stringify(translations) !== JSON.stringify(savedState.translations || {}) ||
        JSON.stringify(customCode) !== JSON.stringify(savedState.customCode) ||
        JSON.stringify(socialMedia) !== JSON.stringify(savedState.socialMedia) ||
        JSON.stringify(socialDraft) !== JSON.stringify(savedState.socialDraft) ||
        JSON.stringify(formDraft) !== JSON.stringify(savedState.formDraft) ||
        JSON.stringify(formMailConfig) !== JSON.stringify(savedState.formMailConfig)
    ), [general, translations, customCode, socialMedia, socialDraft, formDraft, formMailConfig, savedState]);

    useEffect(() => {
        isDirtyRef.current = isDirty;
    }, [isDirty]);

    useEffect(() => {
        fetchSettings();
    }, []);

    useEffect(() => {
        return () => {
            if (!isDirtyRef.current) return;

            setGeneral(savedState.general);
            setTranslations(savedState.translations || {});
            setCustomCode(savedState.customCode);
            setSocialMedia(savedState.socialMedia);
            setSettings((prev) => ({ ...prev, socialMedia: savedState.socialMedia }));
            setSocialDraft(savedState.socialDraft);
            setFormDraft(savedState.formDraft);
            setFormMailConfig(savedState.formMailConfig);
        };
    }, [savedState.general, savedState.translations, savedState.customCode, savedState.socialMedia, savedState.socialDraft, savedState.formDraft, savedState.formMailConfig]);

    useEffect(() => {
        if (!socialSelectorOpen) return undefined;

        const handlePointerDown = (event) => {
            if (platformPickerRef.current && !platformPickerRef.current.contains(event.target)) {
                setSocialSelectorOpen(false);
            }
        };

        document.addEventListener('mousedown', handlePointerDown);
        return () => document.removeEventListener('mousedown', handlePointerDown);
    }, [socialSelectorOpen]);

    useEffect(() => {
        const handleBeforeUnload = (event) => {
            if (!isDirty) return;
            event.preventDefault();
            event.returnValue = '';
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [isDirty]);

    useEffect(() => {
        if (!showSuccess) return;
        const timer = window.setTimeout(() => setShowSuccess(false), 1500);
        return () => window.clearTimeout(timer);
    }, [showSuccess]);

    useEffect(() => {
        applyTheme({
            primary: general.theme_primary_color,
            secondary: general.theme_secondary_color,
            fontFamily: (general.font_family || '').trim() || undefined
        });
    }, [general.theme_primary_color, general.theme_secondary_color, general.font_family]);

    useEffect(() => () => applyTheme(savedThemeRef.current), []);

    const fetchSettings = async () => {
        try {
            const token = localStorage.getItem('authToken');
            const response = await api.get('/admin/settings', {
                headers: { Authorization: `Bearer ${token}` }
            });

            const data = response.data.data || { siteSettings: [], socialMedia: [], formSettings: [] };
            const values = {};

            (data.siteSettings || []).forEach((item) => {
                values[item.key_name] = item.key_value;
            });

            const nextTranslations = {};
            Object.entries(values).forEach(([key, val]) => {
                const match = key.match(/^(.*)__([a-z]{2})$/);
                if (match) {
                    if (!nextTranslations[match[1]]) nextTranslations[match[1]] = {};
                    nextTranslations[match[1]][match[2]] = val;
                }
            });

            const generalState = {
                site_title: values.site_title || '',
                site_description: values.site_description || '',
                site_slogan: values.site_slogan || '',
                keywords: values.keywords || '',
                google_indexing: values.google_indexing === '1' || values.google_indexing === true || values.google_indexing === 'true',
                maintenance_mode: values.maintenance_mode === '1' || values.maintenance_mode === true || values.maintenance_mode === 'true',
                logo_light: values.logo_light || '',
                logo_dark: values.logo_dark || '',
                favicon: values.favicon || '',
                theme_primary_color: values.theme_primary_color || defaultThemeColors.primary,
                theme_secondary_color: values.theme_secondary_color || defaultThemeColors.secondary,
                font_family: values.font_family || 'Inter'
            };
            const customState = {
                google_tracking_code: values.google_tracking_code || '',
                footer_custom_code: values.footer_custom_code || ''
            };
            const socialState = cloneSocialMedia(data.socialMedia || []);
            const formMailOptions = {
                contact_form: (data.formSettings || []).find((item) => item.form_code === 'contact_form').to_email || '',
                hr_form: (data.formSettings || []).find((item) => item.form_code === 'hr_form').to_email || '',
                quote_form: (data.formSettings || []).find((item) => item.form_code === 'quote_form').to_email || ''
            };

            setSettings(data);
            setGeneral(generalState);
            setTranslations(nextTranslations);
            savedThemeRef.current = {
                primary: normalizeHexColor(generalState.theme_primary_color, defaultThemeColors.primary),
                secondary: normalizeHexColor(generalState.theme_secondary_color, defaultThemeColors.secondary),
                fontFamily: (generalState.font_family || '').trim() || 'Inter'
            };
            setCustomCode(customState);
            setSocialMedia(socialState);
            setFormMailConfig(formMailOptions);
            setSavedState({
                general: generalState,
                translations: nextTranslations,
                customCode: customState,
                socialMedia: socialState,
                socialDraft: defaultSocialDraft,
                formDraft: defaultFormDraft,
                formMailConfig: formMailOptions
            });
        } catch (error) {
            console.error('Settings fetch failed:', error);
        } finally {
            setLoading(false);
        }
    };

    const tabLabelMap = useMemo(() => ({
        site: 'Site Bilgileri',
        social: 'Sosyal Medya Hesaplarâ”€â–’',
        forms: 'Form Ayarlarâ”€â–’',
        custom: 'â”œÃ»zel Kod Alanlarâ”€â–’'
    }), []);

    const handleGeneralSave = async () => {
        try {
            setSaving(true);
            const token = localStorage.getItem('authToken');
            const currentGeneral = { ...generalRef.current };
            const currentCustomCode = { ...customCodeRef.current };
            const payload = {
                settings: Object.entries({ ...currentGeneral, ...currentCustomCode }).map(([key_name, key_value]) => ({
                    key_name,
                    key_value: typeof key_value === 'boolean'  (key_value  '1' : '0') : String(key_value  ''),
                    group_name: 'general'
                }))
            };

            const currentTranslations = { ...(translationsRef.current || {}) };
            Object.entries(currentTranslations).forEach(([baseKey, langValues]) => {
                Object.entries(langValues || {}).forEach(([langCode, value]) => {
                    if (!value) return;
                    payload.settings.push({
                        key_name: `${baseKey}__${langCode}`,
                        key_value: String(value),
                        group_name: 'general'
                    });
                });
            });

            await api.put('/admin/settings', payload, {
                headers: { Authorization: `Bearer ${token}` }
            });

            setSavedState((prev) => ({
                ...prev,
                general: currentGeneral,
                translations: currentTranslations,
                customCode: currentCustomCode
            }));
            setGeneral(currentGeneral);
            setTranslations(currentTranslations);
            setCustomCode(currentCustomCode);
            await fetchSettings();
            setShowSuccess(true);
        } catch (error) {
            console.error('Failed to save settings:', error);
        } finally {
            setSaving(false);
        }
    };

    const handleDiscardChanges = () => {
        setGeneral(savedState.general);
        setTranslations(savedState.translations || {});
        setCustomCode(savedState.customCode);
        setSocialMedia(savedState.socialMedia);
        setSettings((prev) => ({ ...prev, socialMedia: savedState.socialMedia }));
        setSocialDraft(savedState.socialDraft);
        setFormDraft(savedState.formDraft);
        setFormMailConfig(savedState.formMailConfig);
        setKeywordInput('');
    };

    const handleStickySave = () => {
        if (activeTab === 'site' || activeTab === 'custom') {
            handleGeneralSave();
            return;
        }

        if (activeTab === 'social') {
            handleSocialBulkSave();
            return;
        }

        if (activeTab === 'forms') {
            handleFormSubmit();
        }
    };

    const handleTabChange = (nextTab) => {
        if (nextTab === activeTab) return;
        if (isDirty) {
            handleDiscardChanges();
        }
        setActiveTab(nextTab);
    };

    const addKeywordTag = () => {
        const nextEntry = keywordInput.trim();
        if (!nextEntry) return;

        const existingTags = parseKeywords(general.keywords);
        const normalized = nextEntry.replace(/,$/, '').trim();
        if (!normalized) return;

        const nextTags = existingTags.includes(normalized)
             existingTags
            : [...existingTags, normalized];

        setGeneral((prev) => ({ ...prev, keywords: nextTags.join(', ') }));
        setKeywordInput('');
    };

    const removeKeywordTag = (tagToRemove) => {
        const nextTags = parseKeywords(general.keywords).filter((tag) => tag !== tagToRemove);
        setGeneral((prev) => ({ ...prev, keywords: nextTags.join(', ') }));
    };

    const updateTranslation = (baseKey) => (code, value) => {
        setTranslations((prev) => ({
            ...prev,
            [baseKey]: { ...(prev[baseKey] || {}), [code]: value }
        }));
    };

    const handleImageUpload = (field, file) => {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            setGeneral((prev) => ({ ...prev, [field]: event.target.result }));
        };
        reader.readAsDataURL(file);
    };

    const handleImageOpen = (url) => {
        if (!url) return;
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    const handleImageRemove = (field) => {
        setGeneral((prev) => ({ ...prev, [field]: '' }));
    };

    const updateSocialMediaList = (updater) => {
        setSocialMedia((prev) => {
            const next = updater(cloneSocialMedia(prev));
            const reordered = reorderSocialMediaList(next);
            setSettings((current) => ({ ...current, socialMedia: reordered }));
            return reordered;
        });
    };

    const handleSocialBulkSave = async () => {
        try {
            setSaving(true);
            const token = localStorage.getItem('authToken');
            const currentSocialMedia = reorderSocialMediaList(cloneSocialMedia(socialMedia));

            await Promise.all(currentSocialMedia.map((item) => {
                const payload = {
                    platform: normalizeSocialPlatform(item.platform),
                    url: item.url || '',
                    sort_order: Number(item.sort_order) || 1,
                    status: item.status  1
                };

                return api.put(`/admin/settings/social/${item.id}`, payload, {
                    headers: { Authorization: `Bearer ${token}` }
                });
            }));

            await api.put('/admin/settings/social/reorder', {
                items: currentSocialMedia.map((item) => ({
                    id: item.id,
                    order_no: Number(item.sort_order) || 1
                }))
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            const savedSocialMedia = reorderSocialMediaList(currentSocialMedia);
            setSavedState((prev) => ({
                ...prev,
                socialMedia: cloneSocialMedia(savedSocialMedia)
            }));
            setSocialMedia(cloneSocialMedia(savedSocialMedia));
            setSettings((prev) => ({ ...prev, socialMedia: cloneSocialMedia(savedSocialMedia) }));
            await fetchSettings();
            setShowSuccess(true);
        } catch (error) {
            console.error('Failed to save social media:', error);
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteSocial = async (id) => {
        const confirmed = await confirm({
            title: 'Sosyal medya kaydâ”€â–’nâ”€â–’ sil',
            message: 'Bu iâ”¼ÅŸlem geri alâ”€â–’namaz. Kaydâ”€â–’ silmek istediâ”€ÅŸinize emin misiniz',
            confirmText: 'Sil',
            cancelText: 'â”€â–‘ptal',
            variant: 'danger'
        });

        if (!confirmed) return;

        try {
            const token = localStorage.getItem('authToken');
            await api.delete(`/admin/settings/social/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            const nextSocialMedia = cloneSocialMedia(socialMedia).filter((item) => item.id !== id);
            setSocialMedia(nextSocialMedia);
            setSettings((prev) => ({ ...prev, socialMedia: nextSocialMedia }));
            setSavedState((prev) => ({ ...prev, socialMedia: nextSocialMedia }));
            setShowSuccess(true);
        } catch (error) {
            console.error('Failed to delete social media:', error);
        }
    };

    const socialLinkMeta = {
        instagram: { icon: FaInstagram, label: 'Instagram' },
        facebook: { icon: FaFacebookF, label: 'Facebook' },
        x: { icon: FaXTwitter, label: 'X' },
        linkedin: { icon: FaLinkedinIn, label: 'LinkedIn' },
        youtube: { icon: FaYoutube, label: 'YouTube' },
        tiktok: { icon: FaTiktok, label: 'TikTok' },
        pinterest: { icon: FaPinterestP, label: 'Pinterest' },
        github: { icon: FaGithub, label: 'GitHub' },
        whatsapp: { icon: FaWhatsapp, label: 'WhatsApp' },
        telegram: { icon: FaTelegram, label: 'Telegram' },
        threads: { icon: FaThreads, label: 'Threads' },
        behance: { icon: FaBehance, label: 'Behance' },
        website: { icon: FaGlobe, label: 'Web' },
        default: { icon: FaGlobe, label: 'Link' }
    };

    const getSocialLinkMeta = (platform = '') => {
        const normalized = normalizeSocialPlatform(platform);
        return socialLinkMeta[normalized] || socialLinkMeta.default;
    };

    const moveSocialMediaItem = (sourceId, targetId) => {
        if (!sourceId || !targetId || sourceId === targetId) return;

        updateSocialMediaList((items) => {
            const current = cloneSocialMedia(items);
            const sourceIndex = current.findIndex((item) => String(item.id) === String(sourceId));
            const targetIndex = current.findIndex((item) => String(item.id) === String(targetId));

            if (sourceIndex === -1 || targetIndex === -1) return current;

            const [movedItem] = current.splice(sourceIndex, 1);
            current.splice(targetIndex, 0, movedItem);
            return current.map((item, index) => ({ ...item, sort_order: index + 1 }));
        });
    };

    const handleManualSortChange = (id, nextOrder) => {
        const nextNumber = Number(nextOrder);
        if (!Number.isFinite(nextNumber) || nextNumber < 1) return;

        updateSocialMediaList((items) => {
            const current = cloneSocialMedia(items);
            const sourceIndex = current.findIndex((item) => String(item.id) === String(id));
            if (sourceIndex === -1) return current;

            const [movedItem] = current.splice(sourceIndex, 1);
            const insertIndex = Math.min(Math.max(nextNumber - 1, 0), current.length);
            current.splice(insertIndex, 0, movedItem);
            return current.map((item, index) => ({ ...item, sort_order: index + 1 }));
        });
    };

    const handleAddSocialAccount = async () => {
        const platform = normalizeSocialPlatform(socialFormPlatform);
        const profileValue = String(socialFormValue || '').trim();
        if (!platform || !profileValue) return;

        const newUrl = buildSocialProfileUrl(platform, profileValue);
        const token = localStorage.getItem('authToken');

        try {
            const response = await api.post('/admin/settings/social', {
                platform,
                url: newUrl,
                sort_order: (socialMedia.length  Math.max(...socialMedia.map((item) => Number(item.sort_order) || 1)) : 0) + 1,
                status: 1
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            const createdItem = {
                id: response.data.data.id || Date.now(),
                platform,
                url: newUrl,
                sort_order: (socialMedia.length  Math.max(...socialMedia.map((item) => Number(item.sort_order) || 1)) : 0) + 1,
                status: 1
            };

            setSocialMedia((prev) => {
                const next = reorderSocialMediaList([...cloneSocialMedia(prev), createdItem]);
                setSettings((current) => ({ ...current, socialMedia: next }));
                return next;
            });
            setSocialFormValue('');
            setSocialFormPlatform('instagram');
            setSocialSelectorOpen(false);
        } catch (error) {
            console.error('Failed to add social account:', error);
        }
    };

    const handleFormSubmit = async () => {
        try {
            setSaving(true);
            const token = localStorage.getItem('authToken');
            const formEntries = [
                {
                    form_name: 'â”€â–‘letiâ”¼ÅŸim Formu',
                    form_code: 'contact_form',
                    to_email: formMailConfig.contact_form || '',
                    cc: '',
                    bcc: '',
                    sender_name: 'CORK Admin'
                },
                {
                    form_name: 'â”€â–‘nsan Kaynaklarâ”€â–’ Formu',
                    form_code: 'hr_form',
                    to_email: formMailConfig.hr_form || '',
                    cc: '',
                    bcc: '',
                    sender_name: 'CORK Admin'
                },
                {
                    form_name: 'Teklif Talep Formu',
                    form_code: 'quote_form',
                    to_email: formMailConfig.quote_form || '',
                    cc: '',
                    bcc: '',
                    sender_name: 'CORK Admin'
                }
            ];

            const existingForms = settings.formSettings || [];

            for (const entry of formEntries) {
                const existingForm = existingForms.find((item) => item.form_code === entry.form_code);
                const payload = {
                    ...entry,
                    status: 1
                };

                if (existingForm.id) {
                    await api.put(`/admin/settings/forms/${existingForm.id}`, payload, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                } else {
                    await api.post('/admin/settings/forms', payload, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                }
            }

            const nextConfig = {
                contact_form: formMailConfig.contact_form,
                hr_form: formMailConfig.hr_form,
                quote_form: formMailConfig.quote_form
            };

            setSavedState((prev) => ({
                ...prev,
                formMailConfig: nextConfig,
                formDraft: { ...defaultFormDraft }
            }));
            setFormMailConfig(nextConfig);
            setFormDraft(defaultFormDraft);
            await fetchSettings();
            setShowSuccess(true);
        } catch (error) {
            console.error('Failed to save form settings:', error);
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteForm = async (id) => {
        try {
            const token = localStorage.getItem('authToken');
            await api.delete(`/admin/settings/forms/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            await fetchSettings();
        } catch (error) {
            console.error('Failed to delete form setting:', error);
        }
    };

    return (
        <div className="page settings-page">
            <div className="page-header-row">
                <h2 className="page-title">Site Ayarlarâ”€â–’</h2>
            </div>

            {loading  (
                <div className="card"><p>Yâ”œâ•kleniyor...</p></div>
            ) : (
                <>
                    <div className="card tab-panel">
                        <div className="tab-bar">
                            {tabs.map((tab) => (
                                <button
                                    key={tab}
                                    type="button"
                                    className={`tab-button ${activeTab === tab  'active' : ''}`}
                                    onClick={() => handleTabChange(tab)}
                                >
                                    {tabLabelMap[tab]}
                                </button>
                            ))}
                        </div>

                        {activeTab === 'site' && (
                            <div className="settings-tab-grid">
                                <div className="settings-fields">
                                    <label>
                                        <span>Title</span>
                                        <input
                                            value={general.site_title}
                                            onChange={(e) => setGeneral((prev) => ({ ...prev, site_title: e.target.value }))}
                                        />
                                        <TranslationInputs
                                            getValue={(code) => translations.site_title.[code]}
                                            onChange={updateTranslation('site_title')}
                                        />
                                    </label>
                                    <label>
                                        <span>Description</span>
                                        <textarea
                                            rows={4}
                                            value={general.site_description}
                                            onChange={(e) => setGeneral((prev) => ({ ...prev, site_description: e.target.value }))}
                                        />
                                        <TranslationInputs
                                            multiline
                                            getValue={(code) => translations.site_description.[code]}
                                            onChange={updateTranslation('site_description')}
                                        />
                                    </label>
                                    <label>
                                        <span>Slogan</span>
                                        <input
                                            value={general.site_slogan}
                                            onChange={(e) => setGeneral((prev) => ({ ...prev, site_slogan: e.target.value }))}
                                        />
                                        <TranslationInputs
                                            getValue={(code) => translations.site_slogan.[code]}
                                            onChange={updateTranslation('site_slogan')}
                                        />
                                    </label>

                                    <label className="keyword-field">
                                        <span>Keywords</span>
                                        <div className="keyword-input-wrap">
                                            <input
                                                type="text"
                                                value={keywordInput}
                                                onChange={(e) => setKeywordInput(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' || e.key === ',') {
                                                        e.preventDefault();
                                                        addKeywordTag();
                                                    }
                                                }}
                                                placeholder="Anahtar kelime ekleyin"
                                            />
                                            <button type="button" className="keyword-add-btn" onClick={addKeywordTag}>Ekle</button>
                                        </div>
                                        <div className="keyword-chip-list">
                                            {parseKeywords(general.keywords).map((keyword) => (
                                                <span key={keyword} className="keyword-chip">
                                                    {keyword}
                                                    <button type="button" onClick={() => removeKeywordTag(keyword)} aria-label={`${keyword} etiketini kaldâ”€â–’r`}>â”œÃ¹</button>
                                                </span>
                                            ))}
                                        </div>
                                    </label>

                                    <div className="toggle-grid">
                                        <div className="toggle-row">
                                            <span className="toggle-label">Google'da â”€â–‘ndekslesin mi</span>
                                            <button
                                                type="button"
                                                className={`toggle-switch ${general.google_indexing  'on' : ''}`}
                                                onClick={() => setGeneral((prev) => ({ ...prev, google_indexing: !prev.google_indexing }))}
                                                aria-label="Google indeksleme durumunu deâ”€ÅŸiâ”¼ÅŸtir"
                                            >
                                                <span className="toggle-thumb" />
                                            </button>
                                        </div>

                                        <div className="toggle-row">
                                            <span className="toggle-label">Bakâ”€â–’m Modu</span>
                                            <button
                                                type="button"
                                                className={`toggle-switch ${general.maintenance_mode  'on' : ''}`}
                                                onClick={() => setGeneral((prev) => ({ ...prev, maintenance_mode: !prev.maintenance_mode }))}
                                                aria-label="Bakâ”€â–’m modu durumunu deâ”€ÅŸiâ”¼ÅŸtir"
                                            >
                                                <span className="toggle-thumb" />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="theme-settings-block">
                                        <h4 className="settings-subheading">Tema Gâ”œÃ‚râ”œâ•nâ”œâ•mâ”œâ•</h4>
                                        <div className="theme-color-row">
                                            <label>
                                                <span>Birincil Renk</span>
                                                <div className="theme-color-field">
                                                    <input
                                                        type="color"
                                                        aria-label="Birincil renk seâ”œÄŸ"
                                                        value={normalizeHexColor(general.theme_primary_color, defaultThemeColors.primary)}
                                                        onChange={(e) => setGeneral((prev) => ({ ...prev, theme_primary_color: e.target.value }))}
                                                    />
                                                    <input
                                                        type="text"
                                                        value={general.theme_primary_color || ''}
                                                        placeholder="#4F46E5"
                                                        onChange={(e) => setGeneral((prev) => ({ ...prev, theme_primary_color: e.target.value }))}
                                                    />
                                                </div>
                                            </label>
                                            <label>
                                                <span>â”€â–‘kincil Renk</span>
                                                <div className="theme-color-field">
                                                    <input
                                                        type="color"
                                                        aria-label="â”€â–‘kincil renk seâ”œÄŸ"
                                                        value={normalizeHexColor(general.theme_secondary_color, defaultThemeColors.secondary)}
                                                        onChange={(e) => setGeneral((prev) => ({ ...prev, theme_secondary_color: e.target.value }))}
                                                    />
                                                    <input
                                                        type="text"
                                                        value={general.theme_secondary_color || ''}
                                                        placeholder="#10B981"
                                                        onChange={(e) => setGeneral((prev) => ({ ...prev, theme_secondary_color: e.target.value }))}
                                                    />
                                                </div>
                                            </label>
                                        </div>
                                        <label>
                                            <span>Yazâ”€â–’ Tipi (Font Family)</span>
                                            <input
                                                type="text"
                                                value={general.font_family  ''}
                                                placeholder="â”œÃ»rn. Inter, Arial, 'Times New Roman', sans-serif"
                                                onChange={(e) => setGeneral((prev) => ({ ...prev, font_family: e.target.value }))}
                                            />
                                            <p className="field-hint">
                                CSS font-family deâ”€ÅŸeri yazâ”€â–’n. â”œÃ»rnek: Poppins, Georgia, "Segoe UI", sans-serif
                                            </p>
                                        </label>
                                    </div>

                                </div>

                                <div className="logo-upload-panel">
                                    <div className="upload-box">
                                        <div className="upload-box__header">
                                            <label className="upload-label">Aâ”œÄŸâ”€â–’k Zemin Logo</label>
                                            {general.logo_light && (
                                                <div className="upload-action-row">
                                                    <button type="button" className="upload-action upload-action--view" onClick={() => handleImageOpen(general.logo_light)} aria-label="Aâ”œÄŸâ”€â–’k zemin logosunu yeni sekmede aâ”œÄŸ">Ã”Ã¥Ã¹</button>
                                                    <button type="button" className="upload-action upload-action--delete" onClick={() => handleImageRemove('logo_light')} aria-label="Aâ”œÄŸâ”€â–’k zemin logosunu sil">Â­ÅŸÃ¹Ã¦</button>
                                                </div>
                                            )}
                                        </div>
                                        <label className="upload-dropzone">
                                            <input type="file" accept="image/*" onChange={(e) => handleImageUpload('logo_light', e.target.files.[0])} />
                                            <span className="upload-dropzone__icon">Ã”Ã§Â¬</span>
                                            <span>{general.logo_light  'Gâ”œÃ‚rseli deâ”€ÅŸiâ”¼ÅŸtir' : 'Gâ”œÃ‚rsel yâ”œâ•kle veya sâ”œâ•râ”œâ•kle'}</span>
                                        </label>
                                        <div className="image-preview">
                                            {general.logo_light  <img src={resolveAssetUrl(general.logo_light)} alt="Aâ”œÄŸâ”€â–’k zemin logo" /> : <span>â”œÃ»nizleme yok</span>}
                                        </div>
                                    </div>

                                    <div className="upload-box">
                                        <div className="upload-box__header">
                                            <label className="upload-label">Koyu Zemin Logo</label>
                                            {general.logo_dark && (
                                                <div className="upload-action-row">
                                                    <button type="button" className="upload-action upload-action--view" onClick={() => handleImageOpen(general.logo_dark)} aria-label="Koyu zemin logosunu yeni sekmede aâ”œÄŸ">Ã”Ã¥Ã¹</button>
                                                    <button type="button" className="upload-action upload-action--delete" onClick={() => handleImageRemove('logo_dark')} aria-label="Koyu zemin logosunu sil">Â­ÅŸÃ¹Ã¦</button>
                                                </div>
                                            )}
                                        </div>
                                        <label className="upload-dropzone">
                                            <input type="file" accept="image/*" onChange={(e) => handleImageUpload('logo_dark', e.target.files.[0])} />
                                            <span className="upload-dropzone__icon">Ã”Ã§Â¬</span>
                                            <span>{general.logo_dark  'Gâ”œÃ‚rseli deâ”€ÅŸiâ”¼ÅŸtir' : 'Gâ”œÃ‚rsel yâ”œâ•kle veya sâ”œâ•râ”œâ•kle'}</span>
                                        </label>
                                        <div className="image-preview dark-preview">
                                            {general.logo_dark  <img src={resolveAssetUrl(general.logo_dark)} alt="Koyu zemin logo" /> : <span>â”œÃ»nizleme yok</span>}
                                        </div>
                                    </div>

                                    <div className="upload-box">
                                        <div className="upload-box__header">
                                            <label className="upload-label">Favicon</label>
                                            {general.favicon && (
                                                <div className="upload-action-row">
                                                    <button type="button" className="upload-action upload-action--view" onClick={() => handleImageOpen(general.favicon)} aria-label="Favicon'â”€â–’ yeni sekmede aâ”œÄŸ">Ã”Ã¥Ã¹</button>
                                                    <button type="button" className="upload-action upload-action--delete" onClick={() => handleImageRemove('favicon')} aria-label="Favicon'â”€â–’ sil">Â­ÅŸÃ¹Ã¦</button>
                                                </div>
                                            )}
                                        </div>
                                        <label className="upload-dropzone">
                                            <input type="file" accept="image/*" onChange={(e) => handleImageUpload('favicon', e.target.files.[0])} />
                                            <span className="upload-dropzone__icon">Ã”Ã§Â¬</span>
                                            <span>{general.favicon  'Gâ”œÃ‚rseli deâ”€ÅŸiâ”¼ÅŸtir' : 'Gâ”œÃ‚rsel yâ”œâ•kle veya sâ”œâ•râ”œâ•kle'}</span>
                                        </label>
                                        <div className="image-preview favicon-preview">
                                            {general.favicon  <img src={resolveAssetUrl(general.favicon)} alt="Favicon" /> : <span>â”œÃ»nizleme yok</span>}
                                        </div>
                                    </div>

                                    <div className="social-link-list">
                                        {(socialMedia || []).filter((item) => item.url).map((item) => {
                                            const meta = getSocialLinkMeta(item.platform);
                                            const Icon = meta.icon;
                                            return (
                                                <a
                                                    key={item.id || item.platform}
                                                    href={item.url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="social-link-item"
                                                    title={item.platform}
                                                >
                                                    <span className="social-link-icon"><Icon size={13} /></span>
                                                    <span className="social-link-text">{meta.label}</span>
                                                </a>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'social' && (
                            <div className="social-tab">
                                <div className="social-manager-layout">
                                    <div className="social-manager-panel social-manager-panel--list">
                                        <div className="social-manager-header">
                                            <h3>Aktif Hesaplar</h3>
                                        </div>

                                        <div className="social-order-list">
                                            {(socialMedia || []).map((item) => {
                                                const Icon = getSocialPlatformIcon(item.platform);

                                                return (
                                                    <div
                                                        key={item.id}
                                                        className="social-order-row"
                                                        draggable
                                                        onDragStart={() => setDraggedSocialId(item.id)}
                                                        onDragOver={(event) => event.preventDefault()}
                                                        onDrop={() => {
                                                            moveSocialMediaItem(draggedSocialId, item.id);
                                                            setDraggedSocialId(null);
                                                        }}
                                                    >
                                                        <button type="button" className="social-row-handle" aria-label="Sâ”œâ•râ”œâ•kle ve taâ”¼ÅŸâ”€â–’">
                                                            <GripVertical size={16} />
                                                        </button>

                                                        <div className="social-row-icon">
                                                            <Icon size={18} />
                                                        </div>

                                                        <input
                                                            type="text"
                                                            value={item.url || ''}
                                                            placeholder="https://..."
                                                            onChange={(event) => {
                                                                const nextUrl = event.target.value;
                                                                updateSocialMediaList((items) => items.map((socialItem) => (
                                                                    String(socialItem.id) === String(item.id)
                                                                         { ...socialItem, url: nextUrl }
                                                                        : socialItem
                                                                )));
                                                            }}
                                                        />

                                                        <input
                                                            type="number"
                                                            min="1"
                                                            className="social-order-input"
                                                            value={Number(item.sort_order) || 1}
                                                            onChange={(event) => handleManualSortChange(item.id, event.target.value)}
                                                        />

                                                        <button
                                                            type="button"
                                                            className="social-row-delete"
                                                            onClick={() => handleDeleteSocial(item.id)}
                                                            aria-label={`${item.platform || 'Sosyal medya'} hesabâ”€â–’nâ”€â–’ sil`}
                                                        >
                                                            <Trash2 size={15} />
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="social-manager-panel social-manager-panel--form">
                                        <div className="social-manager-header">
                                            <h3>Yeni Sosyal Medya Hesabâ”€â–’ Ekle</h3>
                                        </div>

                                        <div className="social-form-block">
                                            <label className="social-form-label">Platform</label>
                                            <div className="platform-picker-wrap" ref={platformPickerRef}>
                                                <button
                                                    type="button"
                                                    className="platform-picker-button"
                                                    onClick={() => setSocialSelectorOpen((prev) => !prev)}
                                                >
                                                    <span className="platform-picker-selected">
                                                        {(() => {
                                                            const OptionIcon = getSocialPlatformIcon(socialFormPlatform);
                                                            return <OptionIcon size={16} />;
                                                        })()}
                                                        <span>{getSocialPlatformOption(socialFormPlatform).label}</span>
                                                    </span>
                                                    <ChevronDown size={16} />
                                                </button>

                                                {socialSelectorOpen && (
                                                    <div className="platform-picker-menu">
                                                        {socialPlatformOptions.map((option) => {
                                                            const OptionIcon = option.icon;
                                                            return (
                                                                <button
                                                                    key={option.value}
                                                                    type="button"
                                                                    className="platform-picker-option"
                                                                    onClick={() => {
                                                                        setSocialFormPlatform(option.value);
                                                                        setSocialSelectorOpen(false);
                                                                    }}
                                                                >
                                                                    <OptionIcon size={16} />
                                                                    <span>{option.label}</span>
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>

                                            <label className="social-form-label">Kullanâ”€â–’câ”€â–’ Adâ”€â–’ / Profil Linki</label>
                                            <input
                                                type="text"
                                                value={socialFormValue}
                                                onChange={(event) => setSocialFormValue(event.target.value)}
                                                placeholder="@username veya https://..."
                                            />

                                            <button
                                                type="button"
                                                className="btn btn-primary social-add-button"
                                                onClick={handleAddSocialAccount}
                                            >
                                                <Plus size={15} />
                                                Hesabâ”€â–’ Ekle
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'forms' && (
                            <div className="form-tab form-mail-settings-tab">
                                <div className="form-mail-settings-grid">
                                    <div className="form-mail-card">
                                        <label className="mail-field">
                                            <span>â”€â–‘letiâ”¼ÅŸim Formu E-posta Adresleri</span>
                                            <div className="mail-input-wrap">
                                                <span className="mail-input-icon"><Mail size={15} /></span>
                                                <input
                                                    type="text"
                                                    value={formMailConfig.contact_form}
                                                    onChange={(e) => setFormMailConfig((prev) => ({ ...prev, contact_form: e.target.value }))}
                                                    placeholder="info@site.com, destek@site.com"
                                                />
                                            </div>
                                        </label>
                                    </div>

                                    <div className="form-mail-card">
                                        <label className="mail-field">
                                            <span>â”€â–‘nsan Kaynaklarâ”€â–’ Formu E-posta Adresleri</span>
                                            <div className="mail-input-wrap">
                                                <span className="mail-input-icon"><Mail size={15} /></span>
                                                <input
                                                    type="text"
                                                    value={formMailConfig.hr_form}
                                                    onChange={(e) => setFormMailConfig((prev) => ({ ...prev, hr_form: e.target.value }))}
                                                    placeholder="ik@site.com, hr@site.com"
                                                />
                                            </div>
                                        </label>
                                    </div>

                                    <div className="form-mail-card">
                                        <label className="mail-field">
                                            <span>Teklif Talep Formu E-posta Adresleri</span>
                                            <div className="mail-input-wrap">
                                                <span className="mail-input-icon"><Mail size={15} /></span>
                                                <input
                                                    type="text"
                                                    value={formMailConfig.quote_form}
                                                    onChange={(e) => setFormMailConfig((prev) => ({ ...prev, quote_form: e.target.value }))}
                                                    placeholder="fiyat@site.com, teklif@site.com"
                                                />
                                            </div>
                                        </label>
                                    </div>
                                </div>

                                <p className="form-mail-note">
                                    Sitenizde bulunan formlarâ”€â–’n bir kopyasâ”€â–’ yukarâ”€â–’da belirtilen mail adreslerine gâ”œÃ‚nderilecektir. Virgâ”œâ•l ile ayâ”€â–’rarak birden fazla mail adresi girebilirsiniz. (â”œÃ»rn: info@site.com, destek@site.com)
                                </p>
                            </div>
                        )}

                        {activeTab === 'custom' && (
                            <div className="custom-code-panel">
                                <label>
                                    <span>Google Takip Kodu</span>
                                    <textarea
                                        rows={8}
                                        value={customCode.google_tracking_code}
                                        onChange={(e) => setCustomCode((prev) => ({ ...prev, google_tracking_code: e.target.value }))}
                                    />
                                </label>
                                <label>
                                    <span>Site Sonu â”œÃ»zel Kod Alanâ”€â–’</span>
                                    <textarea
                                        rows={8}
                                        value={customCode.footer_custom_code}
                                        onChange={(e) => setCustomCode((prev) => ({ ...prev, footer_custom_code: e.target.value }))}
                                    />
                                </label>
                            </div>
                        )}

                    </div>
                </>
            )}

            <FloatingSaveBar
                visible={isDirty}
                saving={saving}
                onSave={handleStickySave}
                onDiscard={handleDiscardChanges}
            />
            <SaveSuccessModal visible={showSuccess} />
        </div>
    );
};

export default SettingsPage;
