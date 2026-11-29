import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import api, { resolveAssetUrl } from '../services/api';
import { utils, writeFile } from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const PAGE_SIZE = 5;

const MessagesPage = () => {
    const [applications, setApplications] = useState([]);
    const [newsletter, setNewsletter] = useState([]);
    const [positionFilter, setPositionFilter] = useState('');
    const [appPage, setAppPage] = useState(1);
    const [newsletterPage, setNewsletterPage] = useState(1);

    const loadData = async () => {
        const [hrRes, newsletterRes] = await Promise.all([
            api.get('/admin/messages/hr-applications', { params: positionFilter ? { position: positionFilter } : {} }),
            api.get('/admin/messages/newsletter')
        ]);

        setApplications(hrRes.data.data || []);
        setNewsletter(newsletterRes.data.data || []);
    };

    useEffect(() => {
        loadData();
    }, [positionFilter]);

    const filteredApplications = useMemo(() => {
        return applications.filter((app) => !positionFilter || app.position?.toLowerCase().includes(positionFilter.toLowerCase()));
    }, [applications, positionFilter]);

    const appTotalPages = Math.max(1, Math.ceil(filteredApplications.length / PAGE_SIZE));
    const newsletterTotalPages = Math.max(1, Math.ceil(newsletter.length / PAGE_SIZE));

    const paginatedApplications = filteredApplications.slice((appPage - 1) * PAGE_SIZE, appPage * PAGE_SIZE);
    const paginatedNewsletter = newsletter.slice((newsletterPage - 1) * PAGE_SIZE, newsletterPage * PAGE_SIZE);

    useEffect(() => {
        setAppPage(1);
    }, [positionFilter]);

    const exportCsv = () => {
        const rows = newsletter.map((item) => [item.email, item.full_name || '', item.status, item.created_at]);
        const worksheet = utils.aoa_to_sheet([['email', 'full_name', 'status', 'created_at'], ...rows]);
        const workbook = utils.book_new();
        utils.book_append_sheet(workbook, worksheet, 'newsletter');
        writeFile(workbook, 'newsletter.xlsx');
        toast.success('E-bülten listesi Excel olarak indirildi.');
    };

    const exportPdf = () => {
        const doc = new jsPDF();
        doc.text('E-Bülten Aboneleri', 14, 15);
        const rows = newsletter.map((item) => [item.email, item.full_name || '', item.status ? 'Aktif' : 'Pasif', item.created_at]);
        doc.autoTable({
            head: [['E-posta', 'Ad Soyad', 'Durum', 'Kayıt Tarihi']],
            body: rows,
            startY: 22,
        });
        doc.save('newsletter.pdf');
        toast.success('E-bülten listesi PDF olarak indirildi.');
    };

    return (
        <div className="page" style={{ display: 'block', minHeight: 'auto' }}>
            <h2>İletişim & Başvurular</h2>

            <div className="card" style={{ marginBottom: 20 }}>
                <h3>İK / Kariyer Başvuruları</h3>
                <div style={{ display: 'flex', gap: 10, marginBottom: 12, alignItems: 'center' }}>
                    <input
                        value={positionFilter}
                        onChange={(e) => setPositionFilter(e.target.value)}
                        placeholder="Pozisyon filtresi"
                        style={{ maxWidth: 260 }}
                    />
                </div>
                <div style={{ display: 'grid', gap: 10 }}>
                    {paginatedApplications.map((app) => (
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
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 }}>
                    <button className="btn" type="button" disabled={appPage === 1} onClick={() => setAppPage((page) => Math.max(1, page - 1))}>Önceki</button>
                    <span>Sayfa {appPage} / {appTotalPages}</span>
                    <button className="btn" type="button" disabled={appPage >= appTotalPages} onClick={() => setAppPage((page) => Math.min(appTotalPages, page + 1))}>Sonraki</button>
                </div>
            </div>

            <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <h3 style={{ margin: 0 }}>E-Bülten Aboneleri</h3>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        <button className="btn" type="button" onClick={exportCsv}>Excel Dışa Aktar</button>
                        <button className="btn btn-danger" type="button" onClick={exportPdf}>PDF Dışa Aktar</button>
                    </div>
                </div>
                <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
                    {paginatedNewsletter.map((subscriber) => (
                        <div key={subscriber.id} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 12 }}>
                            <strong>{subscriber.email}</strong>
                            <div style={{ fontSize: 12, color: '#475569' }}>{subscriber.full_name || 'Ad Soyad yok'}</div>
                        </div>
                    ))}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 }}>
                    <button className="btn" type="button" disabled={newsletterPage === 1} onClick={() => setNewsletterPage((page) => Math.max(1, page - 1))}>Önceki</button>
                    <span>Sayfa {newsletterPage} / {newsletterTotalPages}</span>
                    <button className="btn" type="button" disabled={newsletterPage >= newsletterTotalPages} onClick={() => setNewsletterPage((page) => Math.min(newsletterTotalPages, page + 1))}>Sonraki</button>
                </div>
            </div>
        </div>
    );
};

export default MessagesPage;
