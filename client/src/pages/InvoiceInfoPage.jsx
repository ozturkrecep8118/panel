import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import FloatingSaveBar from '../components/FloatingSaveBar';
import SaveSuccessModal from '../components/SaveSuccessModal';

const defaultInvoice = {
    commercial_title: '',
    short_title: '',
    tax_office: '',
    tax_number: '',
    trade_registry_no: '',
    mersis_no: '',
    e_invoice_registered: false
};

const fieldLabels = {
    commercial_title: 'Ticari Ãœnvan',
    short_title: 'Bilinen KÄ±sa Ãœnvan',
    tax_office: 'Vergi Dairesi',
    tax_number: 'Vergi NumarasÄ±',
    trade_registry_no: 'Ticaret Sicil NumarasÄ±',
    mersis_no: 'Mersis NumarasÄ±'
};

const identityFields = ['commercial_title', 'short_title', 'tax_office', 'tax_number', 'trade_registry_no', 'mersis_no'];

const fieldPlaceholders = {
    commercial_title: 'Ã–ZTÃœRK TÄ°CARET ANONÄ°M ÅÄ°RKETÄ°',
    short_title: 'Ã–ztÃ¼rk A.Å.',
    tax_office: 'KadÄ±kÃ¶y',
    tax_number: '1234567890',
    trade_registry_no: '123456-0',
    mersis_no: '0123456789000001'
};

const InvoiceInfoPage = () => {
    const [form, setForm] = useState(defaultInvoice);
    const [savedForm, setSavedForm] = useState(defaultInvoice);
    const [siteLogos, setSiteLogos] = useState({ logo_light: '', logo_dark: '' });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);

    const isDirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(savedForm), [form, savedForm]);

    useEffect(() => {
        fetchInvoiceSettings();
    }, []);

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

    const fetchInvoiceSettings = async () => {
        try {
            const token = localStorage.getItem('authToken');
            const response = await api.get('/admin/settings', {
                headers: { Authorization: `Bearer ${token}` }
            });

            const siteSettings = response.data?.data?.siteSettings || [];
            const values = {};
            siteSettings.forEach((item) => {
                if (item.group_name === 'institution' || item.group_name === 'general') {
                    values[item.key_name] = item.key_value;
                }
            });

            setSiteLogos({
                logo_light: values.logo_light || '',
                logo_dark: values.logo_dark || ''
            });

            const nextForm = { ...defaultInvoice };
            Object.keys(defaultInvoice).forEach((key) => {
                if (typeof defaultInvoice[key] === 'boolean') {
                    nextForm[key] = values[key] === '1' || values[key] === 'true';
                } else if (values[key] !== undefined && values[key] !== null) {
                    nextForm[key] = String(values[key]);
                }
            });

            setForm(nextForm);
            setSavedForm(nextForm);
        } catch (error) {
            console.error('Invoice settings fetch failed:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            const token = localStorage.getItem('authToken');
            const payload = {
                settings: Object.entries(form).map(([key_name, key_value]) => ({
                    key_name,
                    key_value: typeof key_value === 'boolean' ? (key_value ? '1' : '0') : String(key_value ?? ''),
                    group_name: 'institution'
                }))
            };

            await api.put('/admin/settings', payload, {
                headers: { Authorization: `Bearer ${token}` }
            });

            setSavedForm({ ...form });
            setShowSuccess(true);
        } catch (error) {
            console.error('Failed to save invoice settings:', error);
        } finally {
            setSaving(false);
        }
    };

    const handleDiscard = () => {
        setForm(savedForm);
    };

    if (loading) {
        return <div className="page"><div className="card"><p>YÃ¼kleniyor...</p></div></div>;
    }

    return (
        <div className="page">
            <h2>Kurum Fatura Bilgileri</h2>

            <div className="invoice-layout">
                <div className="card invoice-main-card">
                    <h3>Firma Bilgileri</h3>
                    <div className="invoice-form-grid">
                        {identityFields.map((key) => (
                            <label key={key} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <span>{fieldLabels[key]}</span>
                                <input
                                    value={form[key]}
                                    onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
                                    placeholder={fieldPlaceholders[key]}
                                />
                            </label>
                        ))}

                        <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                            <span className="toggle-label">E-Fatura KayÄ±tlÄ±</span>
                            <button
                                type="button"
                                className={`toggle-switch ${form.e_invoice_registered ? 'on' : ''}`}
                                onClick={() => setForm((prev) => ({ ...prev, e_invoice_registered: !prev.e_invoice_registered }))}
                                aria-label="E-fatura kayÄ±t durumunu deÄŸiÅŸtir"
                            >
                                <span className="toggle-thumb" />
                            </button>
                        </div>
                    </div>
                </div>

                <aside className="invoice-aside">
                    <div className="upload-box">
                        <div className="upload-box__header">
                            <label className="upload-label">Kurum Logosu</label>
                        </div>
                        <div className="image-preview" style={{ minHeight: 120 }}>
                            {siteLogos.logo_light ? (
                                <img src={siteLogos.logo_light} alt="Site logosu (aÃ§Ä±k zemin)" />
                            ) : (
                                <span>Ã–nizleme yok</span>
                            )}
                        </div>
                        {siteLogos.logo_dark && (
                            <div className="image-preview dark-preview" style={{ marginTop: 12, minHeight: 120 }}>
                                <img src={siteLogos.logo_dark} alt="Site logosu (koyu zemin)" />
                            </div>
                        )}
                        <p className="invoice-logo-note">Logo Site AyarlarÄ±'nda yÃ¶netilir.</p>
                        <Link to="/admin/settings" className="btn btn-secondary invoice-logo-link">Site AyarlarÄ±'na Git</Link>
                    </div>
                </aside>
            </div>

            {isDirty && (
                <FloatingSaveBar visible onSave={handleSave} onDiscard={handleDiscard} saving={saving} />
            )}

            <SaveSuccessModal visible={showSuccess} />
        </div>
    );
};

export default InvoiceInfoPage;

