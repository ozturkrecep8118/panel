import { useEffect, useRef, useState } from 'react';
import { Pencil, Trash2, Monitor, Smartphone, GripVertical, Recycle } from 'lucide-react';
import api from '../services/api';
import EmptyState from '../components/EmptyState';
import SaveSuccessModal from '../components/SaveSuccessModal';
import TrashModal from '../components/TrashModal';
import { useConfirm } from '../components/ConfirmModal';
import TranslationInputs from '../components/TranslationInputs';
const defaultForm = {
    type: 'slider',
    title: '',
    subtitle: '',
    description: '',
    web_image: '',
    mobile_image: '',
    link_title: '',
    link_url: ''
};

const sortSliderItems = (list) => [...list].sort((a, b) => {
    const statusDiff = Number(b.status ? 1 : 0) - Number(a.status ? 1 : 0);
    if (statusDiff !== 0) return statusDiff;
    const orderDiff = (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0);
    if (orderDiff !== 0) return orderDiff;
    return a.id - b.id;
});

const SlidersPage = () => {
    const [items, setItems] = useState([]);
    const [form, setForm] = useState(defaultForm);
    const [savedForm, setSavedForm] = useState(defaultForm);
    const [editingId, setEditingId] = useState(null);
    const [saving, setSaving] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [device, setDevice] = useState('web');
    const [showTrash, setShowTrash] = useState(false);
    const [trashedItems, setTrashedItems] = useState([]);
    const [uploadingField, setUploadingField] = useState(null);
    const [translations, setTranslations] = useState({});
    const webFileRef = useRef(null);
    const mobileFileRef = useRef(null);
    const { confirm } = useConfirm();

    const isDirty = JSON.stringify(form) !== JSON.stringify(savedForm);

    useEffect(() => {
        if (!showSuccess) return undefined;
        const timer = window.setTimeout(() => setShowSuccess(false), 1500);
        return () => window.clearTimeout(timer);
    }, [showSuccess]);

    const getAuthHeaders = () => ({
        headers: { Authorization: `Bearer ${localStorage.getItem('authToken')}` }
    });

    const loadData = async () => {
        try {
            const response = await api.get('/admin/sliders');
            setItems(sortSliderItems(response.data.data || []));
        } catch (error) {
            console.error('Sliders fetch failed:', error);
        }
    };

    useEffect(() => {
        loadData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleSubmit = async (event) => {
        event?.preventDefault?.();

        if (!form.title.trim()) {
            window.alert('Slider adÄ± zorunludur.');
            return;
        }

        try {
            setSaving(true);

            if (editingId) {
                await api.put(`/admin/sliders/${editingId}`, { ...form, translations });
                setEditingId(null);
            } else {
                await api.post('/admin/sliders', { ...form, translations });
            }

            setForm(defaultForm);
            setSavedForm(defaultForm);
            setTranslations({});
            await loadData();
            setShowSuccess(true);
        } catch (error) {
            console.error('Slider save failed:', error);
            window.alert(error.response?.data?.message || 'KayÄ±t sÄ±rasÄ±nda bir hata oluÅŸtu.');
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (item) => {
        setEditingId(item.id);
        const next = {
            type: item.type === 'banner' ? 'banner' : 'slider',
            title: item.title || '',
            subtitle: item.subtitle || '',
            description: item.description || '',
            web_image: item.web_image || '',
            mobile_image: item.mobile_image || '',
            link_title: item.link_title || '',
            link_url: item.link_url || ''
        };
        setForm(next);
        setSavedForm(next);
        setTranslations(item.translations || {});
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDelete = async (id) => {
        const confirmed = await confirm({
            title: 'KaydÄ± sil?',
            message: 'KayÄ±t Ã§Ã¶p kutusuna taÅŸÄ±nacak. Geri dÃ¶nÃ¼ÅŸÃ¼m kutusundan geri yÃ¼kleyebilirsiniz. Silmek istediÄŸinize emin misiniz?',
            confirmText: 'Sil',
            cancelText: 'Ä°ptal',
            variant: 'danger'
        });

        if (!confirmed) return;

        try {
            await api.delete(`/admin/sliders/${id}`, getAuthHeaders());
            if (editingId === id) {
                setEditingId(null);
                setForm(defaultForm);
                setSavedForm(defaultForm);
                setTranslations({});
            }
            loadData();
        } catch (error) {
            console.error('Slider delete failed:', error);
        }
    };

    const handleStatusToggle = async (item) => {
        const nextStatus = Number(item.status ? 1 : 0) === 1 ? 0 : 1;

        try {
            await api.put(`/admin/sliders/${item.id}/status`, { status: nextStatus }, getAuthHeaders());
            setItems((prev) => sortSliderItems(prev.map((entry) => (
                entry.id === item.id ? { ...entry, status: nextStatus } : entry
            ))));
        } catch (error) {
            console.error('Slider status update failed:', error);
        }
    };

    const persistSliderOrder = async (orderedItems) => {
        try {
            await api.put('/admin/sliders/reorder', {
                items: orderedItems.map((item, index) => ({ id: item.id, sort_order: index + 1 }))
            }, getAuthHeaders());
        } catch (error) {
            console.error('Slider reorder failed:', error);
        }
    };

    const moveSliderItem = (sourceId, targetId) => {
        if (!sourceId || !targetId || String(sourceId) === String(targetId)) return;

        setItems((prev) => {
            const next = sortSliderItems([...prev]);
            const sourceIndex = next.findIndex((item) => String(item.id) === String(sourceId));
            const targetIndex = next.findIndex((item) => String(item.id) === String(targetId));

            if (sourceIndex === -1 || targetIndex === -1) return prev;

            const [movedItem] = next.splice(sourceIndex, 1);
            next.splice(targetIndex, 0, movedItem);
            const reordered = sortSliderItems(next).map((item, index) => ({ ...item, sort_order: index + 1 }));
            persistSliderOrder(reordered);
            return reordered;
        });
    };

    const handleManualSortChange = (id, value) => {
        const nextNumber = Number(value);
        if (!Number.isFinite(nextNumber) || nextNumber < 1) return;

        setItems((prev) => {
            const current = sortSliderItems([...prev]);
            const sourceIndex = current.findIndex((item) => String(item.id) === String(id));
            if (sourceIndex === -1) return prev;

            const [movedItem] = current.splice(sourceIndex, 1);
            const insertIndex = Math.min(Math.max(nextNumber - 1, 0), current.length);
            current.splice(insertIndex, 0, movedItem);
            const reordered = current.map((item, index) => ({ ...item, sort_order: index + 1 }));
            persistSliderOrder(reordered);
            return reordered;
        });
    };

    const openTrash = async () => {
        try {
            const response = await api.get('/admin/sliders/trash', getAuthHeaders());
            setTrashedItems(response.data.data || []);
            setShowTrash(true);
        } catch (error) {
            console.error('Trashed sliders fetch failed:', error);
        }
    };

    const handleRestoreItem = async (item) => {
        try {
            await api.post(`/admin/sliders/${item.id}/restore`, {}, getAuthHeaders());
            setTrashedItems((prev) => prev.filter((entry) => entry.id !== item.id));
            loadData();
        } catch (error) {
            console.error('Slider restore failed:', error);
        }
    };

    const handlePurgeItem = async (item) => {
        const confirmed = await confirm({
            title: 'KalÄ±cÄ± olarak sil?',
            message: `"${item.title}" kaydÄ± Ã§Ã¶p kutusundan kalÄ±cÄ± olarak silinecek. Bu iÅŸlem geri alÄ±namaz.`,
            confirmText: 'KalÄ±cÄ± Sil',
            cancelText: 'Ä°ptal',
            variant: 'danger'
        });

        if (!confirmed) return;

        try {
            await api.delete(`/admin/sliders/${item.id}/purge`, getAuthHeaders());
            setTrashedItems((prev) => prev.filter((entry) => entry.id !== item.id));
        } catch (error) {
            console.error('Slider purge failed:', error);
        }
    };

    const handleImageUpload = async (field, file) => {
        if (!file) return;

        try {
            setUploadingField(field);
            const token = localStorage.getItem('authToken');
            const formData = new FormData();
            formData.append('file', file);
            formData.append('folder', 'sliders');

            const response = await api.post('/admin/media/upload', formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                },
                timeout: 0
            });

            const url = response.data?.data?.url;
            if (url) {
                setForm((prev) => ({ ...prev, [field]: url }));
            }
        } catch (error) {
            console.error('Slider image upload failed:', error);
        } finally {
            setUploadingField(null);
            if (field === 'web_image' && webFileRef.current) webFileRef.current.value = '';
            if (field === 'mobile_image' && mobileFileRef.current) mobileFileRef.current.value = '';
        }
    };

    const previewImage = device === 'mobile'
        ? (form.mobile_image || form.web_image)
        : (form.web_image || form.mobile_image);
    const previewTitle = form.title.trim() || 'Slider BaÅŸlÄ±ÄŸÄ±';
    const previewKicker = form.subtitle.trim();
    const previewDesc = form.description.trim();
    const showLink = Boolean(form.link_title.trim() || form.link_url.trim());

    return (
        <div className="page">
            <h2>FotoÄŸraf YÃ¶netimi</h2>

            <form onSubmit={handleSubmit} className="dept-form-layout">
                <div className="card">
                    <h3 style={{ textAlign: 'center', marginBottom: 18 }}>{editingId ? 'KaydÄ± DÃ¼zenle' : 'Yeni KayÄ±t Ekle'}</h3>
                    <div className="dept-fields-grid dept-fields-grid--single">
                        <div className="sp-form-row">
                            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <span>Slider AdÄ± *</span>
                                <input placeholder="Ã–rn. Kampanya GÃ¶rseli" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                                <TranslationInputs
                                    getValue={(code) => translations[code]?.title || ''}
                                    onChange={(code, value) => setTranslations((prev) => ({ ...prev, [code]: { ...(prev[code] || {}), title: value } }))}
                                />
                            </label>
                            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <span>Ekstra BaÅŸlÄ±k</span>
                                <input placeholder="Ãœstte gÃ¶rÃ¼nen kÃ¼Ã§Ã¼k baÅŸlÄ±k" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
                                <TranslationInputs
                                    getValue={(code) => translations[code]?.subtitle || ''}
                                    onChange={(code, value) => setTranslations((prev) => ({ ...prev, [code]: { ...(prev[code] || {}), subtitle: value } }))}
                                />
                            </label>
                        </div>

                        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <span>AÃ§Ä±klama</span>
                            <textarea rows={3} placeholder="KÄ±sa aÃ§Ä±klama metni" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                            <TranslationInputs
                                multiline
                                rows={3}
                                getValue={(code) => translations[code]?.description || ''}
                                onChange={(code, value) => setTranslations((prev) => ({ ...prev, [code]: { ...(prev[code] || {}), description: value } }))}
                            />
                        </label>

                        <div className="sp-form-row">
                            <div className="upload-box">
                                <div className="upload-box__header">
                                    <label className="upload-label">Web Resmi</label>
                                    {form.web_image && (
                                        <div className="upload-action-row">
                                            <a className="upload-action upload-action--view" href={form.web_image} target="_blank" rel="noreferrer" aria-label="Web gÃ¶rselini yeni sekmede aÃ§">â†—</a>
                                            <button type="button" className="upload-action upload-action--delete" onClick={() => setForm({ ...form, web_image: '' })} aria-label="Web gÃ¶rselini kaldÄ±r">ğŸ—‘</button>
                                        </div>
                                    )}
                                </div>
                                <label className="upload-dropzone">
                                    <input ref={webFileRef} type="file" accept="image/*" onChange={(e) => handleImageUpload('web_image', e.target.files?.[0])} disabled={uploadingField === 'web_image'} />
                                    <span className="upload-dropzone__icon">â‡ª</span>
                                    <span>{uploadingField === 'web_image' ? 'YÃ¼kleniyor...' : form.web_image ? 'GÃ¶rseli deÄŸiÅŸtir' : 'GÃ¶rsel yÃ¼kle veya sÃ¼rÃ¼kle'}</span>
                                </label>
                                <div className="image-preview slider-image-preview">
                                    {form.web_image ? <img src={form.web_image} alt="Web gÃ¶rseli Ã¶nizleme" /> : <span>Ã–nizleme yok</span>}
                                </div>
                            </div>

                            <div className="upload-box">
                                <div className="upload-box__header">
                                    <label className="upload-label">Mobil Resim</label>
                                    {form.mobile_image && (
                                        <div className="upload-action-row">
                                            <a className="upload-action upload-action--view" href={form.mobile_image} target="_blank" rel="noreferrer" aria-label="Mobil gÃ¶rseli yeni sekmede aÃ§">â†—</a>
                                            <button type="button" className="upload-action upload-action--delete" onClick={() => setForm({ ...form, mobile_image: '' })} aria-label="Mobil gÃ¶rselini kaldÄ±r">ğŸ—‘</button>
                                        </div>
                                    )}
                                </div>
                                <label className="upload-dropzone">
                                    <input ref={mobileFileRef} type="file" accept="image/*" onChange={(e) => handleImageUpload('mobile_image', e.target.files?.[0])} disabled={uploadingField === 'mobile_image'} />
                                    <span className="upload-dropzone__icon">â‡ª</span>
                                    <span>{uploadingField === 'mobile_image' ? 'YÃ¼kleniyor...' : form.mobile_image ? 'GÃ¶rseli deÄŸiÅŸtir' : 'GÃ¶rsel yÃ¼kle veya sÃ¼rÃ¼kle'}</span>
                                </label>
                                <div className="image-preview slider-image-preview">
                                    {form.mobile_image ? <img src={form.mobile_image} alt="Mobil gÃ¶rseli Ã¶nizleme" /> : <span>Ã–nizleme yok</span>}
                                </div>
                            </div>
                        </div>

                        <div className="sp-form-row">
                            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <span>Link BaÅŸlÄ±ÄŸÄ±</span>
                                <input placeholder="Ã–rn. Hemen KeÅŸfet" value={form.link_title} onChange={(e) => setForm({ ...form, link_title: e.target.value })} />
                            </label>
                            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <span>URL</span>
                                <input placeholder="/kampanya veya https://..." value={form.link_url} onChange={(e) => setForm({ ...form, link_url: e.target.value })} />
                            </label>
                        </div>

                        <div className="type-toggle" role="radiogroup" aria-label="KayÄ±t tipi">
                            <label className={`type-option${form.type === 'slider' ? ' active' : ''}`}>
                                <input
                                    type="radio"
                                    name="sliderType"
                                    value="slider"
                                    checked={form.type === 'slider'}
                                    onChange={() => setForm({ ...form, type: 'slider' })}
                                />
                                Slider
                            </label>
                            <label className={`type-option${form.type === 'banner' ? ' active' : ''}`}>
                                <input
                                    type="radio"
                                    name="sliderType"
                                    value="banner"
                                    checked={form.type === 'banner'}
                                    onChange={() => setForm({ ...form, type: 'banner' })}
                                />
                                Banner
                            </label>
                        </div>
                    </div>
                </div>

                <div className="card slider-preview-card">
                    <h3 style={{ textAlign: 'center', marginBottom: 14 }}>Ã–nizleme</h3>
                    <div className="device-tabs">
                        <button
                            type="button"
                            className={`device-tab${device === 'web' ? ' active' : ''}`}
                            onClick={() => setDevice('web')}
                        >
                            <Monitor size={14} /> Web
                        </button>
                        <button
                            type="button"
                            className={`device-tab${device === 'mobile' ? ' active' : ''}`}
                            onClick={() => setDevice('mobile')}
                        >
                            <Smartphone size={14} /> Mobil
                        </button>
                    </div>

                    {form.type === 'slider' ? (
                        <div
                            className={`sp-slider${previewImage ? '' : ' sp-empty'}${device === 'mobile' ? ' sp-mobile' : ''}`}
                            style={previewImage ? { backgroundImage: `url(${previewImage})` } : undefined}
                        >
                            <div className="sp-overlay">
                                {previewKicker && <span className="sp-kicker">{previewKicker}</span>}
                                <h4 className="sp-title">{previewTitle}</h4>
                                {previewDesc && <p className="sp-desc">{previewDesc}</p>}
                                {showLink && (
                                    <span className="sp-btn">{form.link_title.trim() || 'KeÅŸfet'}</span>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div
                            className={`sp-banner${previewImage ? '' : ' sp-empty'}${device === 'mobile' ? ' sp-mobile' : ''}`}
                            style={previewImage ? { backgroundImage: `url(${previewImage})` } : undefined}
                        >
                            <div className="sp-overlay sp-overlay--banner">
                                <div className="sp-banner-text">
                                    {previewKicker && <span className="sp-kicker">{previewKicker}</span>}
                                    <h4 className="sp-title">{previewTitle}</h4>
                                    {previewDesc && <p className="sp-desc">{previewDesc}</p>}
                                </div>
                                {showLink && (
                                    <span className="sp-btn">{form.link_title.trim() || 'KeÅŸfet'}</span>
                                )}
                            </div>
                        </div>
                    )}

                    {!previewImage && (
                        <p className="field-hint" style={{ textAlign: 'center', marginTop: 10 }}>
                            {device === 'web' ? 'Web resmi' : 'Mobil resim'} yÃ¼klediÄŸinizde burada gÃ¶rÃ¼nÃ¼r.
                        </p>
                    )}
                </div>
            </form>

            <div className="card">
                <h3>KayÄ±tlar</h3>
                {items.length ? (
                    <div className="table-scroll">
                        <table className="sliders-table">
                            <thead>
                                <tr>
                                    <th>SÄ±ra</th>
                                    <th>GÃ¶rsel</th>
                                    <th>BaÅŸlÄ±k</th>
                                    <th>TÃ¼r</th>
                                    <th>Link</th>
                                    <th>Durum</th>
                                    <th className="text-center col-actions">Ä°ÅŸlem</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item, index) => (
                                    <tr
                                        key={item.id}
                                        draggable
                                        onDragStart={(e) => e.dataTransfer.setData('text/plain', String(item.id))}
                                        onDragOver={(e) => e.preventDefault()}
                                        onDrop={(e) => {
                                            e.preventDefault();
                                            moveSliderItem(e.dataTransfer.getData('text/plain'), item.id);
                                        }}
                                    >
                                        <td className="col-sort">
                                            <div className="sort-cell">
                                                <GripVertical size={15} className="drag-handle" />
                                                <input
                                                    type="number"
                                                    min="1"
                                                    value={Number(item.sort_order) || index + 1}
                                                    onChange={(e) => handleManualSortChange(item.id, e.target.value)}
                                                    aria-label={`${item.title} sÄ±rasÄ±`}
                                                />
                                            </div>
                                        </td>
                                        <td>
                                            {item.web_image ? (
                                                <img src={item.web_image} alt="" className="slider-thumb" />
                                            ) : (
                                                <div className="slider-thumb slider-thumb--empty">â€”</div>
                                            )}
                                        </td>
                                        <td>
                                            <div className="cell-main">{item.title}</div>
                                            {item.subtitle && <div className="cell-sub">{item.subtitle}</div>}
                                        </td>
                                        <td>
                                            <span className={`badge ${item.type === 'banner' ? 'badge-warn' : 'badge-success'}`}>
                                                {item.type === 'banner' ? 'Banner' : 'Slider'}
                                            </span>
                                        </td>
                                        <td>{item.link_url || 'â€”'}</td>
                                        <td className="text-center">
                                            <button
                                                type="button"
                                                className={`badge badge-clickable ${Number(item.status ? 1 : 0) === 1 ? 'badge-success' : ''}`}
                                                title="Durumu deÄŸiÅŸtir"
                                                aria-label={`${item.title} durumunu deÄŸiÅŸtir`}
                                                onClick={() => handleStatusToggle(item)}
                                            >
                                                {Number(item.status ? 1 : 0) === 1 ? 'Aktif' : 'Pasif'}
                                            </button>
                                        </td>
                                        <td className="text-center col-actions">
                                            <button type="button" className="icon-action-btn" title="DÃ¼zenle" aria-label={`${item.title} kaydÄ±nÄ± dÃ¼zenle`} onClick={() => handleEdit(item)}>
                                                <Pencil size={15} />
                                            </button>
                                            <button type="button" className="icon-action-btn danger" title="Sil" aria-label={`${item.title} kaydÄ±nÄ± sil`} onClick={() => handleDelete(item.id)}>
                                                <Trash2 size={15} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <EmptyState title="KayÄ±t BulunamadÄ±" description="HenÃ¼z slider veya banner eklenmemiÅŸ." />
                )}
            </div>

            {isDirty && (
                <div className="floating-save-bar">
                    <div className="floating-save-bar__content">
                        <span className="floating-save-bar__message">KaydedilmemiÅŸ deÄŸiÅŸiklikleriniz var</span>
                        <div className="floating-save-bar__actions">
                            <button type="button" className="btn btn-ghost" onClick={() => setForm(savedForm)}>VazgeÃ§</button>
                            <button type="button" className="btn" onClick={() => handleSubmit()} disabled={saving}>
                                {saving ? 'Kaydediliyor...' : 'DeÄŸiÅŸiklikleri Kaydet'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <button type="button" className="trash-fab" title="Geri DÃ¶nÃ¼ÅŸÃ¼m" aria-label="Geri dÃ¶nÃ¼ÅŸÃ¼m kutusunu aÃ§" onClick={openTrash}>
                <Recycle size={20} />
            </button>

            <TrashModal
                visible={showTrash}
                title="Geri DÃ¶nÃ¼ÅŸÃ¼m - FotoÄŸraf YÃ¶netimi"
                items={trashedItems}
                getPrimary={(item) => item.title || ''}
                getSecondary={(item) => (item.type === 'banner' ? 'Banner' : 'Slider')}
                getThumbnail={(item) => item.web_image || item.mobile_image}
                onClose={() => setShowTrash(false)}
                onRestore={handleRestoreItem}
                onPurge={handlePurgeItem}
            />

            <SaveSuccessModal visible={showSuccess} />
        </div>
    );
};

export default SlidersPage;



