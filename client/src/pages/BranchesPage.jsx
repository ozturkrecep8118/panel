import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Trash2, Pencil, GripVertical, Building2, Plus, Minus, MapPin, Recycle } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../services/api';
import EmptyState from '../components/EmptyState';
import TranslationInputs from '../components/TranslationInputs';
import FloatingSaveBar from '../components/FloatingSaveBar';
import TrashModal from '../components/TrashModal';
import { useConfirm } from '../components/ConfirmModal';

const DUZCE_MERKEZ = { lat: 40.8438, lng: 31.1565 };

const DEFAULT_MAP_IFRAME = '<iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d48285.67422058754!2d31.11131330059753!3d40.853115140637435!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x409da01b6536d421%3A0xe1d0a622568cf8d7!2zRMO8emNl!5e0!3m2!1str!2str!4v1787478408108!5m2!1str!2str" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>';

const initialBranch = {
    name: '',
    image: '',
    phones: [''],
    emails: [''],
    website: '',
    opening_hours: '',
    closing_hours: '',
    country: 'Türkiye',
    city: '',
    district: '',
    map_code: DEFAULT_MAP_IFRAME,
    lat: '',
    lng: '',
    status: 1
};

const splitList = (value = '') => {
    const parts = String(value).split(',').map((item) => item.trim()).filter(Boolean);
    return parts.length ? parts : [''];
};

const buildEmbedFromCoords = (lat, lng) => (
    `<iframe src="https://www.google.com/maps?q=${lat},${lng}&hl=tr&z=15&output=embed" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>`
);

const extractIframeSrc = (code = '') => {
    const match = String(code).match(/src=["']([^"']+)["']/i);
    return match ? match[1] : '';
};

const sortedBranches = (list) => [...list].sort((a, b) => {
    const statusDiff = Number(b.status ?? 1) - Number(a.status ?? 1);
    if (statusDiff !== 0) return statusDiff;
    const orderDiff = (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0);
    if (orderDiff !== 0) return orderDiff;
    return a.id - b.id;
});

const locationPin = L.divIcon({
    className: 'branch-map-pin',
    html: '<span></span>',
    iconSize: [18, 18],
    iconAnchor: [9, 9]
});

const MAP_TILE_PROVIDERS = [
    {
        name: 'carto',
        url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
        subdomains: 'abcd'
    },
    {
        name: 'osm',
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }
];

const LocationPicker = ({ lat, lng, onPick }) => {
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const markerRef = useRef(null);

    useEffect(() => {
        if (!containerRef.current || mapRef.current) return undefined;

        const map = L.map(containerRef.current, { scrollWheelZoom: false }).setView([DUZCE_MERKEZ.lat, DUZCE_MERKEZ.lng], 12);

        let providerIndex = 0;
        let errorCount = 0;
        let currentLayer = null;

        const attachProvider = () => {
            const provider = MAP_TILE_PROVIDERS[providerIndex];
            currentLayer = L.tileLayer(provider.url, {
                attribution: provider.attribution,
                subdomains: provider.subdomains || 'abc',
                maxZoom: 19
            });

            currentLayer.on('tileerror', () => {
                errorCount += 1;
                if (errorCount >= 4 && providerIndex < MAP_TILE_PROVIDERS.length - 1) {
                    map.removeLayer(currentLayer);
                    providerIndex += 1;
                    errorCount = 0;
                    attachProvider();
                }
            });

            currentLayer.addTo(map);
        };

        attachProvider();
        map.on('click', (event) => onPick(event.latlng.lat, event.latlng.lng));
        markerRef.current = L.marker([DUZCE_MERKEZ.lat, DUZCE_MERKEZ.lng], { icon: locationPin }).addTo(map);
        mapRef.current = map;

        const resizeTimer = window.setTimeout(() => {
            map.invalidateSize();
        }, 200);

        return () => {
            window.clearTimeout(resizeTimer);
            map.remove();
            mapRef.current = null;
            markerRef.current = null;
        };
    }, [onPick]);

    useEffect(() => {
        if (!mapRef.current) return;

        const numLat = Number(lat);
        const numLng = Number(lng);
        const position = Number.isFinite(numLat) && Number.isFinite(numLng)
            ? [numLat, numLng]
            : [DUZCE_MERKEZ.lat, DUZCE_MERKEZ.lng];

        markerRef.current?.setLatLng(position);
        mapRef.current.setView(position, Math.max(mapRef.current.getZoom(), 12));
    }, [lat, lng]);

    return <div ref={containerRef} className="branch-leaflet" />;
};

const BranchesPage = () => {
    const [branches, setBranches] = useState([]);
    const [branchForm, setBranchForm] = useState(initialBranch);
    const [savedBranchForm, setSavedBranchForm] = useState(initialBranch);
    const [editingId, setEditingId] = useState(null);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [draggedBranchId, setDraggedBranchId] = useState(null);
    const [pickingLocation, setPickingLocation] = useState(false);
    const [locationPicked, setLocationPicked] = useState(false);
    const [showTrash, setShowTrash] = useState(false);
    const [trashedBranches, setTrashedBranches] = useState([]);
    const [translations, setTranslations] = useState({});
    const fileInputRef = useRef(null);
    const { confirm } = useConfirm();

    const branchDirty = useMemo(() => (
        JSON.stringify(branchForm) !== JSON.stringify(savedBranchForm)
    ), [branchForm, savedBranchForm]);

    const mapPreviewSrc = useMemo(() => extractIframeSrc(branchForm.map_code), [branchForm.map_code]);

    const fetchData = async () => {
        try {
            const token = localStorage.getItem('authToken');
            const response = await api.get('/admin/branches', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setBranches(sortedBranches(response.data.data?.branches || []));
        } catch (error) {
            console.error('Branches fetch failed:', error);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        const handleBeforeUnload = (event) => {
            if (!branchDirty) return;
            event.preventDefault();
            event.returnValue = '';
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [branchDirty]);

    const handleMapPick = useCallback((pickedLat, pickedLng) => {
        const nextLat = Number(pickedLat).toFixed(6);
        const nextLng = Number(pickedLng).toFixed(6);

        setBranchForm((prev) => ({
            ...prev,
            lat: nextLat,
            lng: nextLng,
            map_code: buildEmbedFromCoords(nextLat, nextLng)
        }));
        setLocationPicked(true);
    }, []);

    const handleCoordChange = (field, value) => {
        setBranchForm((prev) => {
            const next = { ...prev, [field]: value };
            if (next.lat !== '' && next.lng !== '' && Number.isFinite(Number(next.lat)) && Number.isFinite(Number(next.lng))) {
                next.map_code = buildEmbedFromCoords(next.lat, next.lng);
            }
            return next;
        });
    };

    const addListEntry = (field) => {
        setBranchForm((prev) => ({ ...prev, [field]: [...prev[field], ''] }));
    };

    const updateListEntry = (field, index, value) => {
        setBranchForm((prev) => ({
            ...prev,
            [field]: prev[field].map((item, i) => (i === index ? value : item))
        }));
    };

    const removeListEntry = (field, index) => {
        setBranchForm((prev) => ({
            ...prev,
            [field]: prev[field].length > 1 ? prev[field].filter((_, i) => i !== index) : prev[field]
        }));
    };

    const persistBranchOrder = async (orderedItems) => {
        try {
            const token = localStorage.getItem('authToken');
            await api.put('/admin/branches/reorder', {
                items: orderedItems.map((item, index) => ({ id: item.id, sort_order: index + 1 }))
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
        } catch (error) {
            console.error('Branch reorder failed:', error);
        }
    };

    const moveBranchItem = (sourceId, targetId) => {
        if (!sourceId || !targetId || String(sourceId) === String(targetId)) return;

        setBranches((prev) => {
            const next = [...prev];
            const sourceIndex = next.findIndex((item) => String(item.id) === String(sourceId));
            const targetIndex = next.findIndex((item) => String(item.id) === String(targetId));

            if (sourceIndex === -1 || targetIndex === -1) return prev;

            const [movedItem] = next.splice(sourceIndex, 1);
            next.splice(targetIndex, 0, movedItem);
            const reordered = next.map((item, index) => ({ ...item, sort_order: index + 1 }));
            persistBranchOrder(reordered);
            return reordered;
        });
    };

    const handleManualSortChange = (id, value) => {
        const nextNumber = Number(value);
        if (!Number.isFinite(nextNumber) || nextNumber < 1) return;

        setBranches((prev) => {
            const current = [...prev];
            const sourceIndex = current.findIndex((item) => String(item.id) === String(id));
            if (sourceIndex === -1) return prev;

            const [movedItem] = current.splice(sourceIndex, 1);
            const insertIndex = Math.min(Math.max(nextNumber - 1, 0), current.length);
            current.splice(insertIndex, 0, movedItem);
            const reordered = current.map((item, index) => ({ ...item, sort_order: index + 1 }));
            persistBranchOrder(reordered);
            return reordered;
        });
    };

    const handleImageUpload = async (file) => {
        if (!file) return;

        try {
            setUploadingImage(true);
            const token = localStorage.getItem('authToken');
            const formData = new FormData();
            formData.append('file', file);
            formData.append('folder', 'branches');

            const response = await api.post('/admin/media/upload', formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                },
                timeout: 0
            });

            const url = response.data?.data?.url;
            if (url) {
                setBranchForm((prev) => ({ ...prev, image: url }));
                setSavedBranchForm((prev) => prev);
            }
        } catch (error) {
            console.error('Branch image upload failed:', error);
        } finally {
            setUploadingImage(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleImageRemove = () => {
        setBranchForm((prev) => ({ ...prev, image: '' }));
    };

    const handleImageOpen = () => {
        if (!branchForm.image) return;
        window.open(branchForm.image, '_blank', 'noopener,noreferrer');
    };

    const handleSubmit = async (event) => {
        if (event?.preventDefault) event.preventDefault();
        if (!branchForm.name) return;

        try {
            const token = localStorage.getItem('authToken');
            const config = {
                headers: { Authorization: `Bearer ${token}` }
            };

            const payload = {
                name: branchForm.name,
                image: branchForm.image,
                phone: branchForm.phones.map((item) => item.trim()).filter(Boolean).join(', '),
                email: branchForm.emails.map((item) => item.trim()).filter(Boolean).join(', '),
                website: branchForm.website,
                opening_hours: branchForm.opening_hours,
                closing_hours: branchForm.closing_hours,
                country: branchForm.country,
                city: branchForm.city,
                district: branchForm.district,
                map_code: branchForm.map_code,
                lat: branchForm.lat === '' ? null : Number(branchForm.lat),
                lng: branchForm.lng === '' ? null : Number(branchForm.lng),
                status: Number(branchForm.status) === 0 ? 0 : 1,
                translations
            };

            if (editingId) {
                await api.put(`/admin/branches/${editingId}`, payload, config);
                setEditingId(null);
                setBranchForm(initialBranch);
                setSavedBranchForm(initialBranch);
                setTranslations({});
            } else {
                await api.post('/admin/branches', payload, config);
                setBranchForm(initialBranch);
                setSavedBranchForm(initialBranch);
                setTranslations({});
            }

            fetchData();
        } catch (error) {
            console.error('Branch save failed:', error);
        }
    };

    const handleEdit = (branch) => {
        const nextForm = {
            name: branch.name || '',
            image: branch.image || '',
            phones: splitList(branch.phone),
            emails: splitList(branch.email),
            website: branch.website || '',
            opening_hours: branch.opening_hours || '',
            closing_hours: branch.closing_hours || '',
            country: branch.country || 'Türkiye',
            city: branch.city || '',
            district: branch.district || '',
            map_code: branch.map_code || DEFAULT_MAP_IFRAME,
            lat: branch.lat ?? '',
            lng: branch.lng ?? '',
            status: Number(branch.status ?? 1)
        };
        setEditingId(branch.id);
        setBranchForm(nextForm);
        setSavedBranchForm(nextForm);
        setTranslations(branch.translations || {});
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const openTrash = async () => {
        try {
            const token = localStorage.getItem('authToken');
            const response = await api.get('/admin/branches/trash', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTrashedBranches(response.data.data || []);
            setShowTrash(true);
        } catch (error) {
            console.error('Trashed branches fetch failed:', error);
        }
    };

    const handleRestore = async (branch) => {
        try {
            const token = localStorage.getItem('authToken');
            await api.post(`/admin/branches/${branch.id}/restore`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTrashedBranches((prev) => prev.filter((item) => item.id !== branch.id));
            fetchData();
        } catch (error) {
            console.error('Branch restore failed:', error);
        }
    };

    const handlePurge = async (branch) => {
        const confirmed = await confirm({
            title: 'Kalıcı olarak sil?',
            message: `"${branch.name}" çöp kutusundan kalıcı olarak silinecek. Bu işlem geri alınamaz.`,
            confirmText: 'Kalıcı Sil',
            cancelText: 'İptal',
            variant: 'danger'
        });

        if (!confirmed) return;

        try {
            const token = localStorage.getItem('authToken');
            await api.delete(`/admin/branches/${branch.id}/purge`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTrashedBranches((prev) => prev.filter((item) => item.id !== branch.id));
        } catch (error) {
            console.error('Branch purge failed:', error);
        }
    };

    const handleStatusToggle = async (branch) => {
        const nextStatus = Number(branch.status ?? 1) === 1 ? 0 : 1;

        try {
            const token = localStorage.getItem('authToken');
            await api.put(`/admin/branches/${branch.id}/status`, { status: nextStatus }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setBranches((prev) => sortedBranches(prev.map((item) => (
                item.id === branch.id ? { ...item, status: nextStatus } : item
            ))));
        } catch (error) {
            console.error('Branch status update failed:', error);
        }
    };

    const handleDelete = async (id) => {
        const confirmed = await confirm({
            title: 'Şubeyi sil?',
            message: 'Bu işlem geri alınamaz. Şubeyi silmek istediğinize emin misiniz?',
            confirmText: 'Sil',
            cancelText: 'İptal',
            variant: 'danger'
        });

        if (!confirmed) return;

        try {
            const token = localStorage.getItem('authToken');
            await api.delete(`/admin/branches/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (editingId === id) {
                setEditingId(null);
                setBranchForm(initialBranch);
                setSavedBranchForm(initialBranch);
                setTranslations({});
            }

            fetchData();
        } catch (error) {
            console.error('Branch delete failed:', error);
        }
    };

    const resetBranchForm = () => {
        if (editingId) {
            const current = branches.find((item) => item.id === editingId);
            if (current) {
                handleEdit(current);
                return;
            }
        }
        setBranchForm(savedBranchForm);
    };

    const resetToNew = () => {
        setEditingId(null);
        setBranchForm(initialBranch);
        setSavedBranchForm(initialBranch);
        setTranslations({});
    };

    return (
        <div className="page">
            <h2>Şube İşlemleri</h2>

            <div className="branch-layout">
                <div className="card branch-main-card">
                    <h3>{editingId ? 'Şubeyi Düzenle' : 'Şube Ekle'}</h3>

                    <div className="upload-box">
                        <div className="upload-box__header">
                            <label className="upload-label">Şube Görseli</label>
                            {branchForm.image && (
                                <div className="upload-action-row">
                                    <button type="button" className="upload-action upload-action--view" onClick={handleImageOpen} aria-label="Görseli yeni sekmede aç">↗</button>
                                    <button type="button" className="upload-action upload-action--delete" onClick={handleImageRemove} aria-label="Görseli kaldır">🗑</button>
                                </div>
                            )}
                        </div>
                        <label className="upload-dropzone">
                            <input ref={fileInputRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e.target.files?.[0])} disabled={uploadingImage} />
                            <span className="upload-dropzone__icon">⇪</span>
                            <span>{uploadingImage ? 'Yükleniyor...' : branchForm.image ? 'Görseli değiştir' : 'Görsel yükle veya sürükle'}</span>
                        </label>
                        <div className="image-preview branch-image-preview">
                            {branchForm.image ? <img src={branchForm.image} alt="Şube görseli önizleme" /> : <span>Önizleme yok</span>}
                        </div>
                    </div>

                    <div className="branch-fields-grid" style={{ marginTop: 16 }}>
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <span>Şube Adı *</span>
                            <input value={branchForm.name} onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} required />
                            <TranslationInputs
                                getValue={(code) => translations[code]?.name || ''}
                                onChange={(code, value) => setTranslations((prev) => ({ ...prev, [code]: { ...(prev[code] || {}), name: value } }))}
                            />
                        </label>
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <span>Web Sitesi</span>
                            <input value={branchForm.website} onChange={(e) => setBranchForm({ ...branchForm, website: e.target.value })} placeholder="https://..." />
                        </label>

                        <div className="multi-field" style={{ gridColumn: '1 / -1' }}>
                            <div className="multi-field-label-row">
                                <span>Telefon Numaraları</span>
                                <button type="button" className="icon-action-btn" title="Telefon ekle" aria-label="Telefon alanı ekle" onClick={() => addListEntry('phones')}>
                                    <Plus size={15} />
                                </button>
                            </div>
                            {branchForm.phones.map((phone, i) => (
                                <div key={i} className="multi-field-row">
                                    <input
                                        value={phone}
                                        onChange={(e) => updateListEntry('phones', i, e.target.value)}
                                        placeholder={`Telefon ${i + 1}`}
                                    />
                                    {branchForm.phones.length > 1 && (
                                        <button type="button" className="icon-action-btn danger" title="Kaldır" aria-label="Telefon alanını kaldır" onClick={() => removeListEntry('phones', i)}>
                                            <Minus size={15} />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>

                        <div className="multi-field" style={{ gridColumn: '1 / -1' }}>
                            <div className="multi-field-label-row">
                                <span>E-posta Adresleri</span>
                                <button type="button" className="icon-action-btn" title="E-posta ekle" aria-label="E-posta alanı ekle" onClick={() => addListEntry('emails')}>
                                    <Plus size={15} />
                                </button>
                            </div>
                            {branchForm.emails.map((email, i) => (
                                <div key={i} className="multi-field-row">
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(e) => updateListEntry('emails', i, e.target.value)}
                                        placeholder={`E-posta ${i + 1}`}
                                    />
                                    {branchForm.emails.length > 1 && (
                                        <button type="button" className="icon-action-btn danger" title="Kaldır" aria-label="E-posta alanını kaldır" onClick={() => removeListEntry('emails', i)}>
                                            <Minus size={15} />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>

                        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <span>Açılış Saati</span>
                            <input type="time" value={branchForm.opening_hours} onChange={(e) => setBranchForm({ ...branchForm, opening_hours: e.target.value })} />
                        </label>
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <span>Kapanış Saati</span>
                            <input type="time" value={branchForm.closing_hours} onChange={(e) => setBranchForm({ ...branchForm, closing_hours: e.target.value })} />
                        </label>
                    </div>
                </div>

                <div className="card branch-location-card">
                    <h3>Konum Bilgileri</h3>

                    <div className="map-actions-row">
                        {pickingLocation ? (
                            <>
                                <span className={`map-picking-hint${locationPicked ? ' success' : ''}`}>
                                    {locationPicked
                                        ? `Konum seçildi · ${branchForm.lat}, ${branchForm.lng} — kaydedilmeye hazır`
                                        : 'Konumu seçmek için haritada bir noktaya tıklayın'}
                                </span>
                                <button type="button" className="map-select-btn" onClick={() => setPickingLocation(false)}>
                                    {locationPicked ? 'Tamam' : 'İptal'}
                                </button>
                            </>
                        ) : (
                            <button
                                type="button"
                                className="map-select-btn"
                                onClick={() => {
                                    setPickingLocation(true);
                                    setLocationPicked(false);
                                }}
                            >
                                <MapPin size={14} />
                                Haritadan Konum Seç
                            </button>
                        )}
                    </div>

                    <div className="branch-map-wrap">
                        {pickingLocation ? (
                            <LocationPicker
                                lat={branchForm.lat}
                                lng={branchForm.lng}
                                onPick={handleMapPick}
                            />
                        ) : mapPreviewSrc ? (
                            <div className="map-preview-box">
                                <iframe src={mapPreviewSrc} title="Harita önizleme" loading="lazy" allowFullScreen referrerPolicy="no-referrer-when-downgrade" />
                            </div>
                        ) : (
                            <div className="map-preview-empty">Harita kodu girdiğinizde burada görünecek</div>
                        )}
                    </div>
                    <p className="branch-map-hint">Şubenin site ön yüzünde görünecek haritası. Seçilen konum veya girilen enlem/boylam değerleri haritayı otomatik günceller.</p>

                    <div className="branch-fields-grid" style={{ marginTop: 12 }}>
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <span>Ülke</span>
                            <input value={branchForm.country} onChange={(e) => setBranchForm({ ...branchForm, country: e.target.value })} />
                        </label>
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <span>Şehir</span>
                            <input value={branchForm.city} onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })} placeholder="Düzce" />
                        </label>
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <span>İlçe</span>
                            <input value={branchForm.district} onChange={(e) => setBranchForm({ ...branchForm, district: e.target.value })} placeholder="Merkez" />
                        </label>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <span>Enlem (Lat)</span>
                                <input
                                    type="number"
                                    step="any"
                                    value={branchForm.lat}
                                    onChange={(e) => handleCoordChange('lat', e.target.value)}
                                    placeholder={String(DUZCE_MERKEZ.lat)}
                                />
                            </label>
                            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <span>Boylam (Lng)</span>
                                <input
                                    type="number"
                                    step="any"
                                    value={branchForm.lng}
                                    onChange={(e) => handleCoordChange('lng', e.target.value)}
                                    placeholder={String(DUZCE_MERKEZ.lng)}
                                />
                            </label>
                        </div>
                    </div>

                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 16 }}>
                        <span>Harita Kodu (iframe)</span>
                        <textarea
                            rows={4}
                            value={branchForm.map_code}
                            onChange={(e) => setBranchForm({ ...branchForm, map_code: e.target.value })}
                            placeholder='<iframe src="https://www.google.com/maps/embed?pb=..." ...></iframe>'
                        />
                    </label>
                </div>
            </div>

            <div className="card" style={{ marginTop: 24 }}>
                <h3>Şubeler</h3>
                {branches.length ? (
                    <div className="table-scroll">
                        <table className="branches-table">
                            <thead>
                                <tr>
                                    <th className="col-sort">Sıra</th>
                                    <th>Şube</th>
                                    <th>Konum</th>
                                    <th>İletişim</th>
                                    <th>Çalışma Saatleri</th>
                                    <th className="text-center">Durum</th>
                                    <th className="text-center col-actions">İşlem</th>
                                </tr>
                            </thead>
                            <tbody>
                                {branches.map((branch, index) => (
                                    <tr
                                        key={branch.id}
                                        draggable
                                        className={draggedBranchId === branch.id ? 'dragging' : ''}
                                        onDragStart={() => setDraggedBranchId(branch.id)}
                                        onDragOver={(event) => event.preventDefault()}
                                        onDrop={() => {
                                            moveBranchItem(draggedBranchId, branch.id);
                                            setDraggedBranchId(null);
                                        }}
                                        onDragEnd={() => setDraggedBranchId(null)}
                                    >
                                        <td className="col-sort">
                                            <div className="sort-cell">
                                                <GripVertical size={15} className="drag-handle" />
                                                <input
                                                    type="number"
                                                    min="1"
                                                    value={Number(branch.sort_order) || index + 1}
                                                    onChange={(e) => handleManualSortChange(branch.id, e.target.value)}
                                                    aria-label={`${branch.name} sırası`}
                                                />
                                            </div>
                                        </td>
                                        <td>
                                            <div className="branch-name-cell">
                                                <span className="social-row-icon branch-row-icon">
                                                    {branch.image ? <img src={branch.image} alt="" /> : <Building2 size={17} />}
                                                </span>
                                                <strong>{branch.name}</strong>
                                            </div>
                                        </td>
                                        <td>
                                            <div className="cell-main">{[branch.district, branch.city].filter(Boolean).join(' / ') || '—'}</div>
                                            <div className="cell-sub">{branch.country || '—'}</div>
                                        </td>
                                        <td>
                                            <div className="cell-main">{branch.phone || '—'}</div>
                                            <div className="cell-sub">{branch.email || '—'}</div>
                                        </td>
                                        <td>
                                            {branch.opening_hours || branch.closing_hours
                                                ? `${branch.opening_hours || '--:--'} - ${branch.closing_hours || '--:--'}`
                                                : '—'}
                                        </td>
                                        <td className="text-center">
                                            <button
                                                type="button"
                                                className={`badge badge-clickable ${Number(branch.status ?? 1) === 1 ? 'badge-success' : ''}`}
                                                title="Durumu değiştir"
                                                aria-label={`${branch.name} durumunu değiştir`}
                                                onClick={() => handleStatusToggle(branch)}
                                            >
                                                {Number(branch.status ?? 1) === 1 ? 'Aktif' : 'Pasif'}
                                            </button>
                                        </td>
                                        <td className="text-center col-actions">
                                            <button type="button" className="icon-action-btn" title="Düzenle" aria-label={`${branch.name} şubesini düzenle`} onClick={() => handleEdit(branch)}>
                                                <Pencil size={15} />
                                            </button>
                                            <button type="button" className="icon-action-btn danger" title="Sil" aria-label={`${branch.name} şubesini sil`} onClick={() => handleDelete(branch.id)}>
                                                <Trash2 size={15} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <EmptyState title="Kayıt Bulunamadı" description="Henüz şube eklenmemiş." />
                )}
            </div>

            {branchDirty && (
                <FloatingSaveBar
                    visible
                    onSave={() => handleSubmit()}
                    onDiscard={resetBranchForm}
                    message={editingId ? 'Düzenlemeleriniz kaydedilmedi' : 'Kaydedilmemiş değişiklikleriniz var'}
                />
            )}

            {editingId && !branchDirty && (
                <div className="floating-save-bar">
                    <div className="floating-save-bar__content">
                        <span className="floating-save-bar__message">Bir şubeyi düzenliyorsunuz</span>
                        <div className="floating-save-bar__actions">
                            <button type="button" className="btn btn-secondary" onClick={resetToNew}>
                                <Pencil size={14} style={{ marginRight: 6 }} />
                                Yeni Kayıta Geç
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <button type="button" className="trash-fab" title="Geri Dönüşüm" aria-label="Geri dönüşüm kutusunu aç" onClick={openTrash}>
                <Recycle size={20} />
            </button>

            <TrashModal
                visible={showTrash}
                title="Geri Dönüşüm - Şubeler"
                items={trashedBranches}
                getSecondary={(item) => [item.district, item.city].filter(Boolean).join(' / ')}
                getThumbnail={(item) => item.image}
                onClose={() => setShowTrash(false)}
                onRestore={handleRestore}
                onPurge={handlePurge}
            />
        </div>
    );
};

export default BranchesPage;
