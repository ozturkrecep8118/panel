import { useEffect } from 'react';
import { Trash2, RotateCcw, X, Image as ImageIcon } from 'lucide-react';

const formatDate = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const TrashModal = ({
    visible,
    title,
    items = [],
    getPrimary = (item) => item.name || item.bank_name || `#${item.id}`,
    getSecondary,
    getThumbnail,
    onClose,
    onRestore,
    onPurge
}) => {
    useEffect(() => {
        if (!visible || items.length) return undefined;
        const timer = window.setTimeout(() => onClose?.(), 3000);
        return () => window.clearTimeout(timer);
    }, [visible, items.length, onClose]);

    if (!visible) return null;

    return (
        <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 20,
        }} onClick={onClose}>
            <div style={{
                width: 'min(540px, 100%)',
                maxHeight: '80vh',
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--panel)',
                color: 'var(--text)',
                border: '1px solid var(--border)',
                borderRadius: 16,
                padding: 24,
                boxShadow: '0 18px 45px rgba(15, 23, 42, 0.18)',
            }} onClick={(e) => e.stopPropagation()}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                    <h3 style={{ margin: 0, fontSize: 22 }}>{title}</h3>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Kapat"
                        style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b', display: 'flex', padding: 4 }}
                    >
                        <X size={20} />
                    </button>
                </div>

                {items.length ? (
                    <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {items.map((item) => {
                            const thumb = getThumbnail ? getThumbnail(item) : '';

                            return (
                                <div key={item.id} style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 12,
                                    padding: '12px 14px',
                                    borderRadius: 12,
                                    border: '1px solid var(--border)',
                                }}>
                                    {getThumbnail && (
                                        <div style={{
                                            width: 54,
                                            height: 54,
                                            flexShrink: 0,
                                            borderRadius: 10,
                                            overflow: 'hidden',
                                            background: 'var(--panel-alt)',
                                            border: '1px solid var(--border)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}>
                                            {thumb ? (
                                                <img src={thumb} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            ) : (
                                                <ImageIcon size={18} color="#94a3b8" />
                                            )}
                                        </div>
                                    )}
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)' }}>{getPrimary(item)}</div>
                                    {getSecondary && (
                                        <div style={{ fontSize: 12.5, color: 'var(--text-soft)', marginTop: 2 }}>{getSecondary(item)}</div>
                                    )}
                                    <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                                        Silinme: {formatDate(item.deleted_at)}
                                    </div>
                                </div>
                                <button type="button" className="btn" style={{ padding: '7px 12px', fontSize: 13 }} onClick={() => onRestore(item)}>
                                    <RotateCcw size={14} style={{ marginRight: 6 }} />
                                    Geri Yükle
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-danger"
                                    aria-label="Kalıcı olarak sil"
                                    onClick={() => onPurge(item)}
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>
                            );
                        })}
                    </div>
                ) : (
                    <p style={{ margin: '8px 0 4px', color: '#64748b' }}>Çöp kutusu boş. Birkaç saniye içinde kapanacak...</p>
                )}
            </div>
        </div>
    );
};

export default TrashModal;
