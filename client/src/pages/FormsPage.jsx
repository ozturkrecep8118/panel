import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api from '../services/api';
import { useConfirm } from '../components/ConfirmModal';

const FormsPage = () => {
    const [messages, setMessages] = useState([]);
    const [selected, setSelected] = useState(null);
    const { confirm } = useConfirm();

    const loadMessages = async () => {
        const response = await api.get('/admin/forms');
        setMessages(response.data.data || []);
    };

    useEffect(() => {
        loadMessages();
    }, []);

    const openMessage = async (id) => {
        const response = await api.get(`/admin/forms/${id}`);
        setSelected(response.data.data);
        loadMessages();
    };

    const markRead = async (id) => {
        await api.patch(`/admin/forms/${id}/read`);
        toast.success('Mesaj okundu olarak işaretlendi.');
        loadMessages();
        if (selected && selected.id === id) {
            setSelected({ ...selected, is_read: 1 });
        }
    };

    const deleteMessage = async (id) => {
        const confirmed = await confirm({
            title: 'Mesaj Silme',
            message: 'Bu mesajı silmek istediğinizden emin misiniz?',
            confirmText: 'Sil',
            cancelText: 'İptal'
        });

        if (!confirmed) return;

        await api.delete(`/admin/forms/${id}`);
        toast.success('Mesaj silindi.');
        setSelected(null);
        loadMessages();
    };

    return (
        <div className="page" style={{ display: 'block', minHeight: 'auto' }}>
            <h2>Gelen Kutusu</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1.3fr', gap: 20 }}>
                <div className="card">
                    <h3>İletişim Mesajları</h3>
                    <div style={{ display: 'grid', gap: 10 }}>
                        {messages.map((message) => (
                            <button
                                key={message.id}
                                type="button"
                                onClick={() => openMessage(message.id)}
                                style={{
                                    border: '1px solid var(--border)',
                                    borderRadius: 10,
                                    padding: 12,
                                    background: message.is_read ? 'var(--panel)' : 'var(--primary-soft)',
                                    textAlign: 'left',
                                    cursor: 'pointer'
                                }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                                    <strong>{message.full_name}</strong>
                                    {!message.is_read && <span style={{ color: '#4f46e5', fontSize: 11 }}>Yeni</span>}
                                </div>
                                <div style={{ color: '#475569', fontSize: 12 }}>{message.subject || 'Konu yok'}</div>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="card">
                    {selected ? (
                        <>
                            <h3>{selected.subject || 'Mesaj Detayı'}</h3>
                            <div style={{ display: 'grid', gap: 12 }}>
                                <div><strong>Gönderen:</strong> {selected.full_name}</div>
                                <div><strong>E-posta:</strong> {selected.email}</div>
                                <div><strong>Telefon:</strong> {selected.phone}</div>
                                <div><strong>Form:</strong> {selected.form_type}</div>
                                <div style={{ whiteSpace: 'pre-wrap', background: 'var(--panel-alt)', padding: 14, borderRadius: 8 }}>{selected.message}</div>
                            </div>
                            <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
                                {!selected.is_read && <button className="btn" type="button" onClick={() => markRead(selected.id)}>Okundu İşaretle</button>}
                                <button className="btn" type="button" style={{ background: '#ef4444' }} onClick={() => deleteMessage(selected.id)}>Sil</button>
                            </div>
                        </>
                    ) : (
                        <p>Mesaj seçin.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default FormsPage;
