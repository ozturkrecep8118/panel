import { useEffect, useState } from 'react';
import api, { resolveAssetUrl } from '../services/api';

const MediaPage = () => {
    const [items, setItems] = useState([]);
    const [file, setFile] = useState(null);
    const [altText, setAltText] = useState('');

    const loadData = async () => {
        const response = await api.get('/admin/media');
        setItems(response.data.data || []);
    };

    useEffect(() => {
        loadData();
    }, []);

    const handleUpload = async (event) => {
        event.preventDefault();
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);
        formData.append('alt_text', altText);

        await api.post('/admin/media/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 0
        });

        setFile(null);
        setAltText('');
        loadData();
    };

    return (
        <div className="page">
            <h2>Medya Kütüphanesi</h2>
            <form className="card" onSubmit={handleUpload} style={{ marginBottom: 20, display: 'grid', gap: 12, maxWidth: 500 }}>
                <input type="file" onChange={(e) => setFile(e.target.files[0])} />
                <input value={altText} onChange={(e) => setAltText(e.target.value)} placeholder="Alt metni" />
                <button className="btn" type="submit" disabled={!file}>Yükle</button>
            </form>

            <div className="card">
                <h3>Dosyalar</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
                    {items.map((item) => (
                        <div key={item.id} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 10 }}>
                            <img
                                src={resolveAssetUrl(item.filename ? `/uploads/${item.filename}` : item.url || '')}
                                alt={item.alt_text || item.original_name}
                                style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 8 }}
                            />
                            <div style={{ marginTop: 8, fontSize: 12, color: '#475569' }}>{item.original_name}</div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default MediaPage;
