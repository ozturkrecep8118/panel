import { useEffect, useMemo, useState } from 'react';
import api, { resolveAssetUrl } from '../services/api';

const PAGE_SIZE = 5;

const HrApplicationsPage = () => {
    const [applications, setApplications] = useState([]);
    const [positionFilter, setPositionFilter] = useState('');
    const [appPage, setAppPage] = useState(1);
    const [loading, setLoading] = useState(true);

    const loadData = async () => {
        setLoading(true);
        try {
            const response = await api.get('/admin/messages/hr-applications', { params: positionFilter ? { position: positionFilter } : {} });
            setApplications(response.data.data || []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [positionFilter]);

    useEffect(() => {
        setAppPage(1);
    }, [positionFilter]);

    const filteredApplications = useMemo(() => {
        return applications.filter((app) => !positionFilter || app.position?.toLowerCase().includes(positionFilter.toLowerCase()));
    }, [applications, positionFilter]);

    const totalPages = Math.max(1, Math.ceil(filteredApplications.length / PAGE_SIZE));
    const paginated = filteredApplications.slice((appPage - 1) * PAGE_SIZE, appPage * PAGE_SIZE);

    return (
        <div className="page" style={{ display: 'block', minHeight: 'auto' }}>
            <h2>İK / Kariyer Başvuruları</h2>

            <div className="card">
                <div style={{ display: 'flex', gap: 10, marginBottom: 12, alignItems: 'center' }}>
                    <input
                        value={positionFilter}
                        onChange={(e) => setPositionFilter(e.target.value)}
                        placeholder="Pozisyon filtresi"
                        style={{ maxWidth: 260 }}
                    />
                    <span style={{ fontSize: 13, color: '#475569' }}>{filteredApplications.length} başvuru</span>
                </div>

                {loading ? (
                    <p style={{ color: '#475569' }}>Yükleniyor...</p>
                ) : (
                    <div style={{ display: 'grid', gap: 10 }}>
                        {paginated.map((app) => (
                            <div key={app.id} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 12 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <strong>{app.full_name}</strong>
                                    <span style={{ fontSize: 12, color: '#475569' }}>{app.position}</span>
                                </div>
                                <div style={{ color: '#475569', fontSize: 12 }}>{app.email} · {app.phone}</div>
                                <div style={{ marginTop: 8 }}>
                                    {app.cv_file ? (
                                        <a href={resolveAssetUrl(app.cv_file) || '#'} target="_blank" rel="noreferrer">CV indir</a>
                                    ) : (
                                        <span>CV ekli değil</span>
                                    )}
                                </div>
                            </div>
                        ))}
                        {!paginated.length && <p style={{ color: '#94a3b8' }}>Başvuru bulunamadı.</p>}
                    </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 }}>
                    <button className="btn" type="button" disabled={appPage === 1} onClick={() => setAppPage((page) => Math.max(1, page - 1))}>Önceki</button>
                    <span>Sayfa {appPage} / {totalPages}</span>
                    <button className="btn" type="button" disabled={appPage >= totalPages} onClick={() => setAppPage((page) => Math.min(totalPages, page + 1))}>Sonraki</button>
                </div>
            </div>
        </div>
    );
};

export default HrApplicationsPage;