import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Eye, EyeOff, Image as ImageIcon, Mail, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import FloatingSaveBar from '../components/FloatingSaveBar';
import SaveSuccessModal from '../components/SaveSuccessModal';

const defaultForm = {
    system_image_1: '',
    system_image_2: '',
    recaptcha_enabled: false,
    recaptcha_site_key: '',
    recaptcha_secret_key: '',
    smtp_host: '',
    smtp_port: '',
    smtp_username: '',
    smtp_password: '',
    smtp_secure: false,
    smtp_sender_name: ''
};

const SYSTEM_SETTINGS_GROUP = 'system';

const toBoolean = (value) => value === '1' || value === true || value === 'true';

const stableStringify = (value) => {
    if (value === null || typeof value !== 'object') return JSON.stringify(value ?? null);
    if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
};

const SystemSettingsPage = () => {
    const [form, setForm] = useState(defaultForm);
    const [savedForm, setSavedForm] = useState(defaultForm);
    const [loading, setLoading] = useState(true);
    const [hydrated, setHydrated] = useState(false);
    const [saving, setSaving] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [showSmtpPassword, setShowSmtpPassword] = useState(false);

    useEffect(() => {
        if (!showSuccess) return undefined;
        const timer = window.setTimeout(() => setShowSuccess(false), 1500);
        return () => window.clearTimeout(timer);
    }, [showSuccess]);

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

                const nextForm = {
                    system_image_1: values.system_image_1 || '',
                    system_image_2: values.system_image_2 || '',
                    recaptcha_enabled: toBoolean(values.recaptcha_enabled),
                    recaptcha_site_key: values.recaptcha_site_key || '',
                    recaptcha_secret_key: values.recaptcha_secret_key || '',
                    smtp_host: values.smtp_host || '',
                    smtp_port: values.smtp_port || '',
                    smtp_username: '',
                    smtp_password: '',
                    smtp_secure: values.smtp_secure === undefined ? false : toBoolean(values.smtp_secure),
                    smtp_sender_name: values.smtp_sender_name || ''
                };

                setForm(nextForm);
                setSavedForm(nextForm);
            } catch (error) {
                console.error('System settings fetch failed:', error);
            } finally {
                setLoading(false);
                setHydrated(true);
            }
        };

        loadSettings();
    }, []);

    const isDirty = useMemo(
        () => stableStringify(form) !== stableStringify(savedForm),
        [form, savedForm]
    );

    const updateField = (field, value) => {
        setForm((prev) => ({ ...prev, [field]: value }));
    };

    const toggleField = (field) => {
        setForm((prev) => ({ ...prev, [field]: !prev[field] }));
    };

    const handleImageUpload = (field, file) => {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            updateField(field, event.target.result);
        };
        reader.readAsDataURL(file);
    };

    const handleImageOpen = (url) => {
        if (!url) return;
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            const token = localStorage.getItem('authToken');
            const payload = {
                settings: Object.entries(form)
                    .filter(([keyName, keyValue]) => !(
                        (keyName === 'smtp_username' || keyName === 'smtp_password')
                        && String(keyValue ?? '').trim() === ''
                    ))
                    .map(([keyName, keyValue]) => ({
                        key_name: keyName,
                        key_value: typeof keyValue === 'boolean' ? (keyValue ? '1' : '0') : String(keyValue ?? ''),
                        group_name: SYSTEM_SETTINGS_GROUP
                    }))
            };

            await api.put('/admin/settings', payload, {
                headers: { Authorization: `Bearer ${token}` }
            });

            setSavedForm(form);
            setShowSuccess(true);
        } catch (error) {
            console.error('System settings save failed:', error);
            toast.error('Ayarlar kaydedilirken bir hata oluÅŸtu.');
        } finally {
            setSaving(false);
        }
    };

    const renderToggleRow = (field, label, disabled = false, title) => (
        <div className={`sys-toggle-row${disabled ? ' disabled' : ''}`} title={title}>
            <span>{label}</span>
            <button
                type="button"
                className={`toggle-switch ${form[field] ? 'on' : ''}`}
                onClick={() => toggleField(field)}
                disabled={disabled}
                aria-label={label}
            >
                <span className="toggle-thumb" />
            </button>
        </div>
    );

    return (
        <div className="page">
            <h2>Sistem AyarlarÄ±</h2>

            {loading ? (
                <div className="card"><p>YÃ¼kleniyor...</p></div>
            ) : (
                <>
                    <div className="card sys-card">
                        <h4><ImageIcon size={16} /> VarsayÄ±lan GÃ¶rseller</h4>
                        <p className="field-hint">
                            Ä°Ã§erikte resim bulunmadÄ±ÄŸÄ±nda sÄ±rasÄ±yla bu gÃ¶rseller gÃ¶sterilir.
                        </p>
                        <div className="system-images">
                            {[1, 2].map((index) => {
                                const field = `system_image_${index}`;
                                return (
                                    <div className="upload-box" key={field}>
                                        <div className="upload-box__header">
                                            <label className="upload-label">{index}. Resim</label>
                                            {form[field] && (
                                                <div className="upload-action-row">
                                                    <button type="button" className="upload-action upload-action--view" onClick={() => handleImageOpen(form[field])} aria-label={`${index}. resmi yeni sekmede aÃ§`}>â†—</button>
                                                    <button type="button" className="upload-action upload-action--delete" onClick={() => updateField(field, '')} aria-label={`${index}. resmi sil`}>ğŸ—‘</button>
                                                </div>
                                            )}
                                        </div>
                                        <label className="upload-dropzone">
                                            <input type="file" accept="image/*" onChange={(e) => handleImageUpload(field, e.target.files?.[0])} />
                                            <span className="upload-dropzone__icon">â‡ª</span>
                                            <span>{form[field] ? 'GÃ¶rseli deÄŸiÅŸtir' : 'GÃ¶rsel yÃ¼kle veya sÃ¼rÃ¼kle'}</span>
                                        </label>
                                        <div className="image-preview">
                                            {form[field]
                                                ? <img src={form[field]} alt={`${index}. resim`} />
                                                : <span className="image-placeholder">{index}. Resim</span>}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="system-grid">
                        <div className="card sys-card">
                            <h4><ShieldCheck size={16} /> Google reCAPTCHA</h4>
                            {renderToggleRow('recaptcha_enabled', 'reCAPTCHA Aktif')}
                            <label className="sys-field">
                                <span>Site Key</span>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    value={form.recaptcha_site_key}
                                    placeholder="6LcXXXXXXXXXXXXXXXX"
                                    onChange={(e) => updateField('recaptcha_site_key', e.target.value)}
                                />
                            </label>
                            <label className="sys-field">
                                <span>Secret Key</span>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    value={form.recaptcha_secret_key}
                                    placeholder="6LcYYYYYYYYYYYYYYY"
                                    onChange={(e) => updateField('recaptcha_secret_key', e.target.value)}
                                />
                            </label>
                        </div>

                        <div className="card sys-card">
                            <h4><Mail size={16} /> SMTP Mail AyarlarÄ±</h4>
                            <div className="sys-field-row">
                                <label className="sys-field">
                                    <span>SMTP Sunucu Adresi</span>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        value={form.smtp_host}
                                        onChange={(e) => updateField('smtp_host', e.target.value)}
                                    />
                                </label>
                                <label className="sys-field">
                                    <span>SMTP Port</span>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        autoComplete="off"
                                        value={form.smtp_port}
                                        onChange={(e) => updateField('smtp_port', e.target.value.replace(/[^0-9]/g, ''))}
                                    />
                                </label>
                            </div>
                            <div className="sys-field-row">
                                <label className="sys-field">
                                    <span>SMTP KullanÄ±cÄ± AdÄ±</span>
                                    <input
                                        type="text"
                                        autoComplete="new-password"
                                        value={form.smtp_username}
                                        onChange={(e) => updateField('smtp_username', e.target.value)}
                                    />
                                    <small className="smtp-keep-hint">BoÅŸ bÄ±rakÄ±lÄ±rsa kayÄ±tlÄ± kullanÄ±cÄ± adÄ± korunur</small>
                                </label>
                                <label className="sys-field">
                                    <span>SMTP Åifresi</span>
                                    <div className="password-input-wrap">
                                        <input
                                            type={showSmtpPassword ? 'text' : 'password'}
                                            autoComplete="new-password"
                                            value={form.smtp_password}
                                            onChange={(e) => updateField('smtp_password', e.target.value)}
                                        />
                                        <button
                                            type="button"
                                            className="password-toggle"
                                            onClick={() => setShowSmtpPassword((prev) => !prev)}
                                            aria-label={showSmtpPassword ? 'Åifreyi gizle' : 'Åifreyi gÃ¶ster'}
                                        >
                                            {showSmtpPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                                        </button>
                                    </div>
                                    <small className="smtp-keep-hint">BoÅŸ bÄ±rakÄ±lÄ±rsa kayÄ±tlÄ± ÅŸifre korunur</small>
                                </label>
                            </div>
                            <div className="sys-field-row">
                                {renderToggleRow('smtp_secure', 'SSL/TLS Kullan')}
                                <label className="sys-field">
                                    <span>GÃ¶nderen AdÄ±</span>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        value={form.smtp_sender_name}
                                        onChange={(e) => updateField('smtp_sender_name', e.target.value)}
                                    />
                                </label>
                            </div>
                        </div>
                    </div>
                </>
            )}

            <FloatingSaveBar
                visible={hydrated && !loading && isDirty}
                saving={saving}
                onSave={handleSave}
                onDiscard={() => setForm(savedForm)}
            />
            <SaveSuccessModal visible={showSuccess} />
        </div>
    );
};

export default SystemSettingsPage;


