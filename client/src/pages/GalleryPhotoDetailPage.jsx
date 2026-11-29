import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, RotateCcw, RotateCw, Trash2, Copy, Crop, Scaling } from 'lucide-react';
import { toast } from 'react-toastify';
import api, { resolveAssetUrl } from '../services/api';
import { useConfirm } from '../components/ConfirmModal';
import TranslationInputs from '../components/TranslationInputs';

const GalleryPhotoDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [photo, setPhoto] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [rotating, setRotating] = useState(false);
    const [cacheBust, setCacheBust] = useState('');
    const [form, setForm] = useState({ title: '', description: '' });
    const [translations, setTranslations] = useState({});
    const { confirm } = useConfirm();

    const cropAreaRef = useRef(null);
    const dragLineRef = useRef(null);
    const [natural, setNatural] = useState(null);
    const [editing, setEditing] = useState(false);
    const [resizeForm, setResizeForm] = useState({ width: '', height: '', lock: true });
    const [lines, setLines] = useState({ left: 8, right: 92, top: 8, bottom: 92 });

    const bustedImage = photo?.image
        ? photo.image + (cacheBust ? `${photo.image.includes('?') ? '&' : '?'}v=${cacheBust}` : '')
        : '';

    useEffect(() => {
        if (!bustedImage) return undefined;
        const img = new Image();
        img.onload = () => setNatural({ w: img.naturalWidth, h: img.naturalHeight });
        img.src = bustedImage;
    }, [bustedImage]);

    const clampPct = (value) => Math.max(0, Math.min(100, value));

    const pointToPct = (event) => {
        const rect = cropAreaRef.current.getBoundingClientRect();
        return {
            x: ((event.clientX - rect.left) / rect.width) * 100,
            y: ((event.clientY - rect.top) / rect.height) * 100
        };
    };

    const handleLinePointerDown = (event, lineName) => {
        if (!cropAreaRef.current || event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        dragLineRef.current = lineName;
        cropAreaRef.current.setPointerCapture(event.pointerId);
    };

    const handleCropPointerMove = (event) => {
        if (!dragLineRef.current || !cropAreaRef.current) return;

        const point = pointToPct(event);
        const minGap = 2;

        setLines((prev) => {
            switch (dragLineRef.current) {
                case 'left':
                    return { ...prev, left: clampPct(Math.min(point.x, prev.right - minGap)) };
                case 'right':
                    return { ...prev, right: clampPct(Math.max(point.x, prev.left + minGap)) };
                case 'top':
                    return { ...prev, top: clampPct(Math.min(point.y, prev.bottom - minGap)) };
                case 'bottom':
                    return { ...prev, bottom: clampPct(Math.max(point.y, prev.top + minGap)) };
                default:
                    return prev;
            }
        });
    };

    const handleCropPointerUp = () => {
        dragLineRef.current = null;
    };

    const resetCropLines = () => setLines({ left: 0, right: 100, top: 0, bottom: 100 });

    const applyAspectPreset = (ratio) => {
        if (!natural) return;
        const na = natural.w / natural.h;
        let w;
        let h;

        if (ratio <= na) {
            w = (ratio * 100) / na;
            h = 100;
        } else {
            w = 100;
            h = (na * 100) / ratio;
        }

        const x = (100 - w) / 2;
        const y = (100 - h) / 2;
        setLines({ left: x, right: x + w, top: y, bottom: y + h });
    };

    const applyResize = async () => {
        const width = Number(resizeForm.width);

        if (!Number.isFinite(width) || width < 16) {
            toast.error('Geçerli bir genişlik girin (en az 16 px).');
            return;
        }

        const rawHeight = String(resizeForm.height).trim();
        const height = rawHeight === '' ? null : Number(rawHeight);

        try {
            setEditing(true);
            await api.post(`/admin/gallery/photos/${id}/transform`, {
                action: 'resize',
                width,
                height
            });
            toast.success('Görsel yeniden boyutlandırıldı.');
            setCacheBust(Date.now());
            resetCropLines();
        } catch (error) {
            console.error('Gallery photo resize failed:', error);
        } finally {
            setEditing(false);
        }
    };

    const handleResizeInput = (field, value) => {
        if (field === 'lock') {
            setResizeForm((prev) => ({ ...prev, lock: !prev.lock }));
            return;
        }

        const numeric = value.replace(/[^0-9]/g, '');

        setResizeForm((prev) => {
            const next = { ...prev, [field]: numeric };
            if (next.lock && natural && natural.w > 0 && numeric !== '') {
                if (field === 'width') {
                    next.height = String(Math.round((Number(numeric) * natural.h) / natural.w));
                } else {
                    next.width = String(Math.round((Number(numeric) * natural.w) / natural.h));
                }
            }
            return next;
        });
    };

    const applyCrop = async () => {
        if (!lines || lines.right - lines.left < 2 || lines.bottom - lines.top < 2) {
            toast.error('Kırpma alanı çok küçük görünüyor, çizgileri biraz daha açın.');
            return;
        }

        try {
            setEditing(true);
            await api.post(`/admin/gallery/photos/${id}/transform`, {
                action: 'crop',
                left: Number(lines.left.toFixed(2)),
                top: Number(lines.top.toFixed(2)),
                width: Number((lines.right - lines.left).toFixed(2)),
                height: Number((lines.bottom - lines.top).toFixed(2))
            });
            toast.success('Görsel kırpıldı.');
            setCacheBust(Date.now());
            resetCropLines();
        } catch (error) {
            console.error('Gallery photo crop failed:', error);
        } finally {
            setEditing(false);
        }
    };

    useEffect(() => {
        const loadPhoto = async () => {
            try {
                const response = await api.get(`/admin/gallery/photos/${id}`);
                const item = response.data.data;
                if (!item) {
                    toast.error('Fotoğraf bulunamadı.');
                    navigate('/admin/gallery', { replace: true });
                    return;
                }
                setPhoto(item);
                setForm({
                    title: item.title || '',
                    description: item.description || ''
                });
                setTranslations(item.translations || {});
            } catch (error) {
                console.error('Gallery photo fetch failed:', error);
                toast.error('Fotoğraf yüklenirken bir hata oluştu.');
                navigate('/admin/gallery', { replace: true });
            } finally {
                setLoading(false);
            }
        };

        loadPhoto();
    }, [id, navigate]);

    const handleRotate = async (angle) => {
        try {
            setRotating(true);
            await api.post(`/admin/gallery/photos/${id}/rotate`, { angle });
            setCacheBust(Date.now());
            toast.success('Fotoğraf döndürüldü.');
        } catch (error) {
            console.error('Gallery photo rotate failed:', error);
        } finally {
            setRotating(false);
        }
    };

    const handleToggleStatus = async () => {
        const nextStatus = Number(photo?.status ?? 1) === 1 ? 0 : 1;

        try {
            await api.put(`/admin/gallery/photos/${id}/status`, { status: nextStatus });
            setPhoto((prev) => ({ ...prev, status: nextStatus }));
            toast.success(nextStatus === 1 ? 'Fotoğraf aktife alındı.' : 'Fotoğraf pasife alındı.');
        } catch (error) {
            console.error('Gallery photo status update failed:', error);
        }
    };

    const handleCopyUrl = async () => {
        if (!photo?.image) return;

        try {
            await navigator.clipboard.writeText(resolveAssetUrl(photo.image) || photo.image || '');
            toast.success('Resim adresi kopyalandı.');
        } catch (error) {
            console.error('Copy image url failed:', error);
        }
    };

    const handleDelete = async () => {
        const confirmed = await confirm({
            title: 'Fotoğrafı sil?',
            message: 'Fotoğraf çöp kutusuna taşınacak. Geri dönüşüm kutusundan geri yükleyebilirsiniz. Silmek istediğinize emin misiniz?',
            confirmText: 'Sil',
            cancelText: 'İptal',
            variant: 'danger'
        });

        if (!confirmed) return;

        try {
            await api.delete(`/admin/gallery/photos/${id}`);
            toast.success('Fotoğraf çöp kutusuna taşındı.');
            navigate('/admin/gallery', { state: { imgVersion: Date.now() } });
        } catch (error) {
            console.error('Gallery photo delete failed:', error);
        }
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            await api.put(`/admin/gallery/photos/${id}`, {
                title: form.title.trim(),
                description: form.description.trim(),
                translations
            });
            toast.success('Fotoğraf bilgileri kaydedildi.');
            navigate('/admin/gallery', { state: { imgVersion: Date.now() } });
        } catch (error) {
            console.error('Gallery photo update failed:', error);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="page">
                <h2>Fotoğraf Detayı</h2>
                <div className="card">
                    <p className="field-hint" style={{ textAlign: 'center' }}>Yükleniyor...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="page">
            <h2>Fotoğraf Detayı</h2>

            <div className="card gallery-detail-grid">
                <div className="gallery-detail-preview-wrap">
                    <div className="gallery-detail-preview">
                        <img
                            src={bustedImage}
                            alt={form.title || 'Galeri fotoğrafı'}
                        />
                    </div>
                    <div className="gallery-detail-toolbar">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            disabled={rotating}
                            onClick={() => handleRotate(270)}
                        >
                            <RotateCcw size={15} />
                            Sola Döndür
                        </button>
                        <button
                            type="button"
                            className="btn btn-secondary"
                            disabled={rotating}
                            onClick={() => handleRotate(90)}
                        >
                            <RotateCw size={15} />
                            Sağa Döndür
                        </button>
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={handleCopyUrl}
                        >
                            <Copy size={15} />
                            Adresi Kopyala
                        </button>
                    </div>
                    {photo?.created_at && (
                        <p className="gallery-detail-meta">
                            Yüklenme: {new Date(photo.created_at).toLocaleString('tr-TR')}
                        </p>
                    )}
                </div>

                <div className="gallery-detail-form">
                    <label>
                        <span>Başlık</span>
                        <input
                            type="text"
                            value={form.title}
                            placeholder="Fotoğraf başlığı"
                            onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                        />
                        <TranslationInputs
                            getValue={(code) => translations[code]?.title || ''}
                            onChange={(code, value) => setTranslations((prev) => ({ ...prev, [code]: { ...(prev[code] || {}), title: value } }))}
                        />
                    </label>

                    <label>
                        <span>Açıklama</span>
                        <textarea
                            rows={5}
                            value={form.description}
                            placeholder="Fotoğraf açıklaması"
                            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                        />
                        <TranslationInputs
                            multiline
                            rows={5}
                            getValue={(code) => translations[code]?.description || ''}
                            onChange={(code, value) => setTranslations((prev) => ({ ...prev, [code]: { ...(prev[code] || {}), description: value } }))}
                        />
                    </label>

                    <div className="gallery-detail-actions">
                        <div className="gallery-detail-actions-group">
                            <button
                                type="button"
                                className={`badge badge-clickable ${Number(photo?.status ?? 1) === 1 ? 'badge-success' : ''}`}
                                title={Number(photo?.status ?? 1) === 1 ? 'Pasife al' : 'Aktife al'}
                                onClick={handleToggleStatus}
                            >
                                {Number(photo?.status ?? 1) === 1 ? 'Aktif' : 'Pasif'}
                            </button>
                            <button type="button" className="btn btn-danger" onClick={handleDelete}>
                                <Trash2 size={15} />
                                Sil
                            </button>
                        </div>
                        <div className="gallery-detail-actions-group">
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={() => navigate('/admin/gallery', { state: { imgVersion: Date.now() } })}
                            >
                                <ArrowLeft size={15} />
                                Geri Dön
                            </button>
                            <button
                                type="button"
                                className="btn btn-primary"
                                disabled={saving}
                                onClick={handleSave}
                            >
                                <Save size={15} />
                                {saving ? 'Kaydediliyor...' : 'Kaydet'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="card gallery-edit-card">
                <h3>Görsel Düzenleme</h3>
                <div className="gallery-edit-grid">
                    <div className="gallery-resize-panel">
                        <h4><Scaling size={15} /> Boyutlandır</h4>
                        <p className="gallery-detail-meta" style={{ textAlign: 'left' }}>
                            Mevcut boyut: {natural ? `${natural.w} × ${natural.h} px` : '...'}
                        </p>
                        <label>
                            <span>Genişlik (px)</span>
                            <input
                                type="text"
                                inputMode="numeric"
                                value={resizeForm.width}
                                placeholder="Örn. 1200"
                                onChange={(e) => handleResizeInput('width', e.target.value)}
                            />
                        </label>
                        <label>
                            <span>Yükseklik (px)</span>
                            <input
                                type="text"
                                inputMode="numeric"
                                value={resizeForm.height}
                                placeholder={resizeForm.lock ? 'Otomatik' : 'Boş bırakılırsa orana göre'}
                                onChange={(e) => handleResizeInput('height', e.target.value)}
                            />
                        </label>
                        <label className="gallery-lock-row">
                            <input
                                type="checkbox"
                                checked={resizeForm.lock}
                                onChange={() => handleResizeInput('lock')}
                            />
                            <span>En-boy oranını koru</span>
                        </label>
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={editing || !resizeForm.width}
                            onClick={applyResize}
                        >
                            Boyutlandır ve Kaydet
                        </button>
                    </div>

                    <div className="gallery-crop-panel">
                        <h4><Crop size={15} /> Kırp</h4>
                        <div className="gallery-crop-presets">
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => applyAspectPreset(1)}>1:1</button>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => applyAspectPreset(4 / 3)}>4:3</button>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => applyAspectPreset(16 / 9)}>16:9</button>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={resetCropLines}>Alanı Sıfırla</button>
                        </div>

                        {bustedImage && (
                            <div
                                ref={cropAreaRef}
                                className="gallery-crop-area"
                                onPointerMove={handleCropPointerMove}
                                onPointerUp={handleCropPointerUp}
                            >
                                <img src={bustedImage} alt="Kırpma önizleme" draggable={false} />

                                <div className="crop-shade" style={{ left: 0, right: 0, top: 0, height: `${lines.top}%` }} />
                                <div className="crop-shade" style={{ left: 0, right: 0, top: `${lines.bottom}%`, bottom: 0 }} />
                                <div className="crop-shade" style={{ left: 0, width: `${lines.left}%`, top: `${lines.top}%`, height: `${lines.bottom - lines.top}%` }} />
                                <div className="crop-shade" style={{ right: 0, width: `${100 - lines.right}%`, top: `${lines.top}%`, height: `${lines.bottom - lines.top}%` }} />

                                {[1, 2].map((third) => (
                                    <span
                                        key={`crop-guide-v-${third}`}
                                        className="crop-guide crop-guide--v"
                                        style={{
                                            left: `${lines.left + ((lines.right - lines.left) * third) / 3}%`,
                                            top: `${lines.top}%`,
                                            height: `${lines.bottom - lines.top}%`
                                        }}
                                    />
                                ))}
                                {[1, 2].map((third) => (
                                    <span
                                        key={`crop-guide-h-${third}`}
                                        className="crop-guide crop-guide--h"
                                        style={{
                                            top: `${lines.top + ((lines.bottom - lines.top) * third) / 3}%`,
                                            left: `${lines.left}%`,
                                            width: `${lines.right - lines.left}%`
                                        }}
                                    />
                                ))}

                                <span
                                    className="crop-line crop-line--v"
                                    style={{ left: `${lines.left}%`, top: `${lines.top}%`, height: `${lines.bottom - lines.top}%` }}
                                    onPointerDown={(e) => handleLinePointerDown(e, 'left')}
                                />
                                <span
                                    className="crop-line crop-line--v"
                                    style={{ left: `${lines.right}%`, top: `${lines.top}%`, height: `${lines.bottom - lines.top}%` }}
                                    onPointerDown={(e) => handleLinePointerDown(e, 'right')}
                                />
                                <span
                                    className="crop-line crop-line--h"
                                    style={{ top: `${lines.top}%`, left: `${lines.left}%`, width: `${lines.right - lines.left}%` }}
                                    onPointerDown={(e) => handleLinePointerDown(e, 'top')}
                                />
                                <span
                                    className="crop-line crop-line--h"
                                    style={{ top: `${lines.bottom}%`, left: `${lines.left}%`, width: `${lines.right - lines.left}%` }}
                                    onPointerDown={(e) => handleLinePointerDown(e, 'bottom')}
                                />
                            </div>
                        )}

                        <p className="gallery-detail-meta" style={{ textAlign: 'left' }}>
                            Üstten alta ve yandan yana uzanan çizgileri sürükleyerek kırpma alanını belirleyin.
                        </p>
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={editing}
                            onClick={applyCrop}
                        >
                            Kırp ve Kaydet
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default GalleryPhotoDetailPage;
