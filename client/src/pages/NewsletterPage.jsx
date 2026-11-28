import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api from '../services/api';
import { utils, writeFile } from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const PAGE_SIZE = 5;

const NewsletterPage = () => {
    const [newsletter, setNewsletter] = useState([]);
    const [loading, setLoading] = useState(true);
    const [newsletterPage, setNewsletterPage] = useState(1);

    const loadData = async () => {
        setLoading(true);
        try {
            const response = await api.get('/admin/messages/newsletter');
            setNewsletter(response.data.data || []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const totalPages = Math.max(1, Math.ceil(newsletter.length / PAGE_SIZE));
    const paginated = newsletter.slice((newsletterPage - 1) * PAGE_SIZE, newsletterPage * PAGE_SIZE);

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
            <h2>E-Bülten Aboneleri</h2>

            <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
                    <span style={{ fontSize: 13, color: '#475569' }}>{newsletter.length} abone</span>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        <button className="btn" type="button" onClick={exportCsv}>Excel Dışa Aktar</button>
                        <button className="btn btn-danger" type="button" onClick={exportPdf}>PDF Dışa Aktar</button>
                    </div>
                </div>

                {loading ? (
                    <p style={{ color: '#475569' }}>Yükleniyor...</p>
                ) : (
                    <div style={{ display: 'grid', gap: 10 }}>
                        {paginated.map((subscriber) => (
                            <div key={subscriber.id} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 12 }}>
                                <strong>{subscriber.email}</strong>
                                <div style={{ fontSize: 12, color: '#475569' }}>{subscriber.full_name || 'Ad Soyad yok'}</div>
                            </div>
                        ))}
                        {!paginated.length && <p style={{ color: '#94a3b8' }}>Abone bulunamadı.</p>}
                    </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 }}>
                    <button className="btn" type="button" disabled={newsletterPage === 1} onClick={() => setNewsletterPage((page) => Math.max(1, page - 1))}>Önceki</button>
                    <span>Sayfa {newsletterPage} / {totalPages}</span>
                    <button className="btn" type="button" disabled={newsletterPage >= totalPages} onClick={() => setNewsletterPage((page) => Math.min(totalPages, page + 1))}>Sonraki</button>
                </div>
            </div>
        </div>
    );
};

export default NewsletterPage;