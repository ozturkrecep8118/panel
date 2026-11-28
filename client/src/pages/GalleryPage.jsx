import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Trash2, Recycle, Maximize2 } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../services/api';
import TrashModal from '../components/TrashModal';
import { useConfirm } from '../components/ConfirmModal';

const sortGalleryItems = (list) => [...list].sort((a, b) => {
    const statusDiff = Number(b.status ?? 1) - Number(a.status ?? 1);
    if (statusDiff !== 0) return statusDiff;
    const orderDiff = (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0);
    if (orderDiff !== 0) return orderDiff;
    return a.id - b.id;
});

const GalleryPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const imageVersion = location.state?.imgVersion || '';
    const [items, setItems] = useState([]);
    const [showTrash, setShowTrash] = useState(false);
    const [trashedItems, setTrashedItems] = useState([]);
    const [uploading, setUploading] = useState(false);
    const [dragActive, setDragActive] = useState(false);
    const [search, setSearch] = useState('');
    const [selectedIds, setSelectedIds] = useState([]);
    const [deletingBulk, setDeletingBulk] = useState(false);
    const [bulkStatusBusy, setBulkStatusBusy] = useState(false);
    const fileRef = useRef(null);
    const { confirm } = useConfirm();

    const selectedCount = selectedIds.length;
    const visibleItems = useMemo(() => {
        const query = search.trim().toLocaleLowerCase('tr');
        if (!query) return items;
        return items.filter((item) => String(item.title || '').toLocaleLowerCase('tr').includes(query));
    }, [items, search]);
    const visibleIds = visibleItems.map((item) => item.id);
    const allSelected = visibleItems.length > 0 && visibleIds.every((id) => selectedIds.includes(id));

    const toggleSelect = (id) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((entry) => entry !== id) : [...prev, id]));
    };

    const toggleSelectAll = () => {
        setSelectedIds((prev) => (allSelected
            ? prev.filter((id) => !visibleIds.includes(id))
            : [...new Set([...prev, ...visibleIds])]));
    };

    const getAuthHeaders = () => ({
        headers: { Authorization: `Bearer ${localStorage.getItem('authToken')}` }
    });

    const photoSrc = (url) => (
        url + (imageVersion ? `${url.includes('?') ? '&' : '?'}v=${imageVersion}` : '')
    );

    const loadData = async () => {
        try {
            const response = await api.get('/admin/gallery/photos');
            setItems(sortGalleryItems(response.data.data || []));
        } catch (error) {
            console.error('Gallery fetch failed:', error);
        }
    };

    useEffect(() => {
        loadData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const preventDefault = (event) => event.preventDefault();
        window.addEventListener('dragover', preventDefault);
        window.addEventListener('drop', preventDefault);
        return () => {
            window.removeEventListener('dragover', preventDefault);
            window.removeEventListener('drop', preventDefault);
        };
    }, []);

    const handleUpload = async (fileList) => {
        const files = Array.from(fileList || []);
        if (!files.length) return;

        try {
            setUploading(true);
            const token = localStorage.getItem('authToken');
            const formData = new FormData();
            files.forEach((file) => formData.append('files', file));

            await api.post('/admin/gallery/photos', formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                },
                timeout: 0
            });

            toast.success(`${files.length} fotoğraf yüklendi.`);
            await loadData();
        } catch (error) {
            console.error('Gallery upload failed:', error);
        } finally {
            setUploading(false);
            if (fileRef.current) fileRef.current.value = '';
        }
    };

    const handleDelete = async (id) => {
        const confirmed = await confirm({
            title: 'Fotoğrafı sil?',
            message: 'Fotoğraf çöp kutusuna taşınacak. Geri dönüşüm kutusundan geri yükleyebilirsiniz. Silmek istediğinize emin misiniz?',
            confirmText: 'Sil',
            cancelText: 'İptal',
            variant: 'danger'
        });

        if (!confirmed) return;

        try {
            await api.delete(`/admin/gallery/photos/${id}`, getAuthHeaders());
            loadData();
        } catch (error) {
            console.error('Gallery photo delete failed:', error);
        }
    };

    const handleBulkDelete = async () => {
        if (!selectedIds.length) return;

        const confirmed = await confirm({
            title: 'Seçilenleri sil?',
            message: `${selectedIds.length} fotoğraf çöp kutusuna taşınacak. Geri dönüşüm kutusundan geri yükleyebilirsiniz. Devam etmek istiyor musunuz?`,
            confirmText: 'Sil',
            cancelText: 'İptal',
            variant: 'danger'
        });

        if (!confirmed) return;

        try {
            setDeletingBulk(true);
            await Promise.all(selectedIds.map((id) => api.delete(`/admin/gallery/photos/${id}`, getAuthHeaders())));
            setSelectedIds([]);
            loadData();
        } catch (error) {
            console.error('Gallery bulk delete failed:', error);
            loadData();
        } finally {
            setDeletingBulk(false);
        }
    };

    const handleBulkStatus = async (status) => {
        if (!selectedIds.length) return;

        try {
            setBulkStatusBusy(true);
            await Promise.all(selectedIds.map((id) => api.put(
                `/admin/gallery/photos/${id}/status`,
                { status },
                getAuthHeaders()
            )));
            toast.success(status === 1 ? 'Seçilen fotoğraflar aktife alındı.' : 'Seçilen fotoğraflar pasife alındı.');
            setSelectedIds([]);
            loadData();
        } catch (error) {
            console.error('Gallery bulk status update failed:', error);
        } finally {
            setBulkStatusBusy(false);
        }
    };

    const handleToggle = async (item) => {
        const nextStatus = Number(item.status ?? 1) === 1 ? 0 : 1;

        try {
            await api.put(`/admin/gallery/photos/${item.id}/status`, { status: nextStatus }, getAuthHeaders());
            setItems((prev) => sortGalleryItems(prev.map((entry) => (
                entry.id === item.id ? { ...entry, status: nextStatus } : entry
            ))));
        } catch (error) {
            console.error('Gallery status update failed:', error);
        }
    };

    const persistOrder = async (orderedItems) => {
        try {
            await api.put('/admin/gallery/photos/reorder', {
                items: orderedItems.map((item, index) => ({ id: item.id, sort_order: index + 1 }))
            }, getAuthHeaders());
        } catch (error) {
            console.error('Gallery reorder failed:', error);
        }
    };

    const moveItem = (sourceId, targetId) => {
        if (!sourceId || !targetId || String(sourceId) === String(targetId)) return;

        setItems((prev) => {
            const next = [...prev];
            const sourceIndex = next.findIndex((item) => String(item.id) === String(sourceId));
            const targetIndex = next.findIndex((item) => String(item.id) === String(targetId));

            if (sourceIndex === -1 || targetIndex === -1) return prev;

            const [movedItem] = next.splice(sourceIndex, 1);
            next.splice(targetIndex, 0, movedItem);
            const reordered = next.map((item, index) => ({ ...item, sort_order: index + 1 }));
            persistOrder(reordered);
            return reordered;
        });
    };

    const openTrash = async () => {
        try {
            const response = await api.get('/admin/gallery/photos/trash', getAuthHeaders());
            setTrashedItems(response.data.data || []);
            setShowTrash(true);
        } catch (error) {
            console.error('Trashed gallery photos fetch failed:', error);
        }
    };

    const handleRestorePhoto = async (item) => {
        try {
            await api.post(`/admin/gallery/photos/${item.id}/restore`, {}, getAuthHeaders());
            setTrashedItems((prev) => prev.filter((entry) => entry.id !== item.id));
            loadData();
        } catch (error) {
            console.error('Gallery restore failed:', error);
        }
    };

    const handlePurgePhoto = async (item) => {
        const confirmed = await confirm({
            title: 'Kalıcı olarak sil?',
            message: 'Bu fotoğraf çöp kutusundan kalıcı olarak silinecek. Bu işlem geri alınamaz.',
            confirmText: 'Kalıcı Sil',
            cancelText: 'İptal',
            variant: 'danger'
        });

        if (!confirmed) return;

        try {
            await api.delete(`/admin/gallery/photos/${item.id}/purge`, getAuthHeaders());
            setTrashedItems((prev) => prev.filter((entry) => entry.id !== item.id));
        } catch (error) {
            console.error('Gallery purge failed:', error);
        }
    };

    return (
        <div className="page">
            <h2>Foto Galeri</h2>

            <div className="card">
                <label
                    className={`upload-dropzone gallery-dropzone${dragActive ? ' drag-active' : ''}`}
                    onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(e) => {
                        e.preventDefault();
                        setDragActive(false);
                        if (e.dataTransfer.files?.length) handleUpload(e.dataTransfer.files);
                    }}
                >
                    <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => handleUpload(e.target.files)}
                        disabled={uploading}
                    />
                    <span className="upload-dropzone__icon">⇪</span>
                    <span>{uploading ? 'Yükleniyor...' : 'Fotoğraf yükle (tıkla veya dosyaları buraya sürükle)'}</span>
                </label>

                {items.length ? (
                    <>
                        <div className="gallery-toolbar">
                            <input
                                type="text"
                                className="gallery-search"
                                placeholder="Başlığa göre ara..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                            <label className="gallery-select-all">
                                <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} />
                                <span>Tümünü Seç</span>
                            </label>
                            <span className="gallery-selected-count">{selectedCount ? `${selectedCount} fotoğraf seçildi` : ''}</span>
                            <div className="gallery-bulk-actions">
                                <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    disabled={!selectedCount || bulkStatusBusy || deletingBulk}
                                    onClick={() => handleBulkStatus(1)}
                                >
                                    Aktife Çıkar
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    disabled={!selectedCount || bulkStatusBusy || deletingBulk}
                                    onClick={() => handleBulkStatus(0)}
                                >
                                    Pasife Al
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    disabled={!selectedCount || deletingBulk}
                                    onClick={handleBulkDelete}
                                >
                                    {deletingBulk ? 'Siliniyor...' : 'Seçilenleri Sil'}
                                </button>
                            </div>
                        </div>

                        {visibleItems.length ? (
                            <div className="gallery-grid">
                            {visibleItems.map((item) => (
                                <div
                                    key={item.id}
                                    className={`gallery-tile${Number(item.status ?? 1) === 1 ? '' : ' gallery-tile--passive'}${selectedIds.includes(item.id) ? ' gallery-tile--selected' : ''}`}
                                    draggable
                                    onClick={() => navigate(`/admin/gallery/${item.id}`)}
                                    onDragStart={(e) => {
                                        if (e.target.closest('.gallery-check')) {
                                            e.preventDefault();
                                            return;
                                        }
                                        e.dataTransfer.setData('text/plain', String(item.id));
                                    }}
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={(e) => {
                                        e.preventDefault();
                                        moveItem(e.dataTransfer.getData('text/plain'), item.id);
                                    }}
                                >
                                    <label className="gallery-check" onClick={(e) => e.stopPropagation()}>
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.includes(item.id)}
                                            onChange={() => toggleSelect(item.id)}
                                            onClick={(e) => e.stopPropagation()}
                                            aria-label="Fotoğrafı seç"
                                        />
                                    </label>
                                    <img
                                        src={photoSrc(item.image)}
                                        alt={item.title || ''}
                                        title="Detayını görüntüle"
                                    />
                                    {item.title && <span className="gallery-tile__title">{item.title}</span>}
                                    <div className="gallery-tile__overlay">
                                        <button
                                            type="button"
                                            className={`badge badge-clickable ${Number(item.status ?? 1) === 1 ? 'badge-success' : ''}`}
                                            title={Number(item.status ?? 1) === 1 ? 'Pasife al' : 'Aktife al'}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleToggle(item);
                                            }}
                                        >
                                            {Number(item.status ?? 1) === 1 ? 'Aktif' : 'Pasif'}
                                        </button>
                                        <div className="gallery-tile__actions">
                                            <button
                                                type="button"
                                                className="gallery-tile__detail"
                                                title="Detayına git"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    navigate(`/admin/gallery/${item.id}`);
                                                }}
                                            >
                                                <Maximize2 size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                className="gallery-tile__delete"
                                                title="Sil"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDelete(item.id);
                                                }}
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            </div>
                        ) : (
                            <p className="field-hint" style={{ textAlign: 'center' }}>Aramanıza uygun fotoğraf bulunamadı.</p>
                        )}
                    </>
                ) : (
                    <p className="field-hint" style={{ textAlign: 'center' }}>Henüz fotoğraf eklenmemiş.</p>
                )}
            </div>

            <button type="button" className="trash-fab" title="Geri Dönüşüm" aria-label="Geri dönüşüm kutusunu aç" onClick={openTrash}>
                <Recycle size={20} />
            </button>

            <TrashModal
                visible={showTrash}
                title="Geri Dönüşüm - Foto Galeri"
                items={trashedItems}
                getPrimary={(item) => item.title?.trim() || 'Fotoğraf'}
                getSecondary={() => 'Galeri'}
                getThumbnail={(item) => item.image}
                onClose={() => setShowTrash(false)}
                onRestore={handleRestorePhoto}
                onPurge={handlePurgePhoto}
            />
        </div>
    );
};

export default GalleryPage;
