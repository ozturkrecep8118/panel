import { useEffect, useRef, useState } from 'react';
import { Trash2, Pencil, GripVertical, Recycle, Copy } from 'lucide-react';
import api from '../services/api';
import EmptyState from '../components/EmptyState';
import FloatingSaveBar from '../components/FloatingSaveBar';
import SaveSuccessModal from '../components/SaveSuccessModal';
import TrashModal from '../components/TrashModal';
import { useConfirm } from '../components/ConfirmModal';

const initialAccount = {
    bank_name: '',
    branch_name: '',
    account_holder: '',
    account_number: '',
    iban: '',
    swift: '',
    currency: 'TRY',
    description: '',
    sort_order: 0,
    status: 1
};

const currencyOptions = ['TRY', 'USD', 'EUR', 'GBP'];

const sortedAccounts = (list) => [...list].sort((a, b) => {
    const statusDiff = Number(b.status ? 1 : 0) - Number(a.status ? 1 : 0);
    if (statusDiff !== 0) return statusDiff;
    const orderDiff = (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0);
    if (orderDiff !== 0) return orderDiff;
    return a.id - b.id;
});

const bankOptions = [
    'Akbank',
    'Albaraka TÃ¼rk',
    'Alternatif Bank',
    'Burgan Bank',
    'DenizBank',
    'Fibabanka',
    'Garanti BBVA',
    'Halkbank',
    'HSBC',
    'ICBC Turkey',
    'Ä°ÅŸ BankasÄ±',
    'ING Bank',
    'Kuveyt TÃ¼rk',
    'Odeabank',
    'PTT',
    'QNB Finansbank',
    'TEB',
    'TÃ¼rkiye Finans',
    'VakÄ±fBank',
    'VakÄ±f KatÄ±lÄ±m',
    'YapÄ± Kredi',
    'Ziraat BankasÄ±',
    'Ziraat KatÄ±lÄ±m'
];

const BANK_META = {
    'Akbank': { domain: 'akbank.com', color: '#DA291C', accLen: 12 },
    'Albaraka TÃ¼rk': { domain: 'albaraka.com.tr', color: '#0E8F82', accLen: 14 },
    'Alternatif Bank': { domain: 'alternatifbank.com.tr', color: '#EE7623', accLen: 11 },
    'Burgan Bank': { domain: 'burganbank.com', color: '#003DA5', accLen: 12 },
    'DenizBank': { domain: 'denizbank.com', color: '#1B3D8F', accLen: 12 },
    'Fibabanka': { domain: 'fibabanka.com.tr', color: '#00539F', accLen: 12 },
    'Garanti BBVA': { domain: 'garanti.com.tr', color: '#00539B', accLen: 9 },
    'Halkbank': { domain: 'halkbank.com.tr', color: '#00447C', accLen: 12 },
    'HSBC': { domain: 'hsbc.com.tr', color: '#DB0011', accLen: 12 },
    'ICBC Turkey': { domain: 'icbc.com.tr', color: '#C7000B', accLen: 12 },
    'Ä°ÅŸ BankasÄ±': { domain: 'isbank.com.tr', color: '#0B67B2', accLen: 15 },
    'ING Bank': { domain: 'ing.com.tr', color: '#FF6200', accLen: 12 },
    'Kuveyt TÃ¼rk': { domain: 'kuveytturk.com.tr', color: '#009266', accLen: 14 },
    'Odeabank': { domain: 'odeabank.com.tr', color: '#8E24AA', accLen: 12 },
    'PTT': { domain: 'ptt.gov.tr', color: '#005BAC', accLen: 12 },
    'QNB Finansbank': { domain: 'qnbfinansbank.com', color: '#5F259F', accLen: 15 },
    'TEB': { domain: 'teb.com.tr', color: '#009DDC', accLen: 12 },
    'TÃ¼rkiye Finans': { domain: 'turkiyefinans.com.tr', color: '#00843D', accLen: 12 },
    'VakÄ±fBank': { domain: 'vakifbank.com.tr', color: '#123262', accLen: 15 },
    'VakÄ±f KatÄ±lÄ±m': { domain: 'vakifkatilim.com.tr', color: '#00968F', accLen: 14 },
    'YapÄ± Kredi': { domain: 'yapikredi.com.tr', color: '#0F4C9C', accLen: 16 },
    'Ziraat BankasÄ±': { domain: 'ziraatbank.com.tr', color: '#7A1F3D', accLen: 13 },
    'Ziraat KatÄ±lÄ±m': { domain: 'ziraatkatilim.com.tr', color: '#00806B', accLen: 14 }
};

const accLengthFor = (bankName) => BANK_META[bankName]?.accLen || 16;

const maskPattern = (len) => ('â€¢'.repeat(len)).replace(/(.{4})/g, '$1 ').trim();

const BankAccountsPage = () => {
    const [accounts, setAccounts] = useState([]);
    const [form, setForm] = useState(initialAccount);
    const [savedForm, setSavedForm] = useState(initialAccount);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [draggedAccountId, setDraggedAccountId] = useState(null);
    const [showTrash, setShowTrash] = useState(false);
    const [trashedAccounts, setTrashedAccounts] = useState([]);
    const [copiedIban, setCopiedIban] = useState(false);
    const { confirm } = useConfirm();

    const isDirty = JSON.stringify(form) !== JSON.stringify(savedForm);

    useEffect(() => {
        fetchAccounts();
    }, []);

    useEffect(() => {
        if (!showSuccess) return;
        const timer = window.setTimeout(() => setShowSuccess(false), 1500);
        return () => window.clearTimeout(timer);
    }, [showSuccess]);

    const fetchAccounts = async () => {
        try {
            const token = localStorage.getItem('authToken');
            const response = await api.get('/admin/bank-accounts', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setAccounts(sortedAccounts(response.data.data || []));
        } catch (error) {
            console.error('Bank accounts fetch failed:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setSaving(true);
            const token = localStorage.getItem('authToken');
            const config = {
                headers: { Authorization: `Bearer ${token}` }
            };

            if (editingId) {
                await api.put(`/admin/bank-accounts/${editingId}`, form, config);
            } else {
                await api.post('/admin/bank-accounts', form, config);
            }

            setForm(initialAccount);
            setSavedForm(initialAccount);
            setEditingId(null);
            await fetchAccounts();
            setShowSuccess(true);
        } catch (error) {
            console.error('Bank account save failed:', error);
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (account) => {
        setEditingId(account.id);
        setForm({
            bank_name: account.bank_name || '',
            branch_name: account.branch_name || '',
            account_holder: account.account_holder || '',
            account_number: account.account_number || '',
            iban: account.iban || '',
            swift: account.swift || '',
            currency: account.currency || 'TRY',
            description: account.description || '',
            sort_order: Number(account.sort_order) || 0,
            status: account.status ? 1 : 0
        });
        setSavedForm({
            bank_name: account.bank_name || '',
            branch_name: account.branch_name || '',
            account_holder: account.account_holder || '',
            account_number: account.account_number || '',
            iban: account.iban || '',
            swift: account.swift || '',
            currency: account.currency || 'TRY',
            description: account.description || '',
            sort_order: Number(account.sort_order) || 0,
            status: account.status ? 1 : 0
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDelete = async (id) => {
        const confirmed = await confirm({
            title: 'Banka hesabÄ±nÄ± sil?',
            message: 'Bu iÅŸlem geri alÄ±namaz. HesabÄ± silmek istediÄŸinize emin misiniz?',
            confirmText: 'Sil',
            cancelText: 'Ä°ptal',
            variant: 'danger'
        });

        if (!confirmed) return;

        try {
            const token = localStorage.getItem('authToken');
            await api.delete(`/admin/bank-accounts/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (editingId === id) {
                setEditingId(null);
                setForm(initialAccount);
                setSavedForm(initialAccount);
            }

            fetchAccounts();
        } catch (error) {
            console.error('Bank account delete failed:', error);
        }
    };

    const openTrash = async () => {
        try {
            const token = localStorage.getItem('authToken');
            const response = await api.get('/admin/bank-accounts/trash', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTrashedAccounts(response.data.data || []);
            setShowTrash(true);
        } catch (error) {
            console.error('Trashed bank accounts fetch failed:', error);
        }
    };

    const handleRestore = async (account) => {
        try {
            const token = localStorage.getItem('authToken');
            await api.post(`/admin/bank-accounts/${account.id}/restore`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTrashedAccounts((prev) => prev.filter((item) => item.id !== account.id));
            fetchAccounts();
        } catch (error) {
            console.error('Bank account restore failed:', error);
        }
    };

    const handlePurge = async (account) => {
        const confirmed = await confirm({
            title: 'KalÄ±cÄ± olarak sil?',
            message: `"${account.bank_name}" hesabÄ± Ã§Ã¶p kutusundan kalÄ±cÄ± olarak silinecek. Bu iÅŸlem geri alÄ±namaz.`,
            confirmText: 'KalÄ±cÄ± Sil',
            cancelText: 'Ä°ptal',
            variant: 'danger'
        });

        if (!confirmed) return;

        try {
            const token = localStorage.getItem('authToken');
            await api.delete(`/admin/bank-accounts/${account.id}/purge`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTrashedAccounts((prev) => prev.filter((item) => item.id !== account.id));
        } catch (error) {
            console.error('Bank account purge failed:', error);
        }
    };

    const handleStatusToggle = async (account) => {
        const nextStatus = Number(account.status ? 1 : 0) === 1 ? 0 : 1;

        try {
            const token = localStorage.getItem('authToken');
            await api.put(`/admin/bank-accounts/${account.id}/status`, { status: nextStatus }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setAccounts((prev) => sortedAccounts(prev.map((item) => (
                item.id === account.id ? { ...item, status: nextStatus } : item
            ))));
        } catch (error) {
            console.error('Bank account status update failed:', error);
        }
    };

    const handleDiscard = () => {
        setForm(savedForm);
    };

    const persistAccountOrder = async (orderedItems) => {
        try {
            const token = localStorage.getItem('authToken');
            await api.put('/admin/bank-accounts/reorder', {
                items: orderedItems.map((item, index) => ({ id: item.id, sort_order: index + 1 }))
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
        } catch (error) {
            console.error('Bank account reorder failed:', error);
        }
    };

    const moveAccountItem = (sourceId, targetId) => {
        if (!sourceId || !targetId || String(sourceId) === String(targetId)) return;

        setAccounts((prev) => {
            const next = [...prev];
            const sourceIndex = next.findIndex((item) => String(item.id) === String(sourceId));
            const targetIndex = next.findIndex((item) => String(item.id) === String(targetId));

            if (sourceIndex === -1 || targetIndex === -1) return prev;

            const [movedItem] = next.splice(sourceIndex, 1);
            next.splice(targetIndex, 0, movedItem);
            const reordered = next.map((item, index) => ({ ...item, sort_order: index + 1 }));
            persistAccountOrder(reordered);
            return reordered;
        });
    };

    const handleManualSortChange = (id, value) => {
        const nextNumber = Number(value);
        if (!Number.isFinite(nextNumber) || nextNumber < 1) return;

        setAccounts((prev) => {
            const current = [...prev];
            const sourceIndex = current.findIndex((item) => String(item.id) === String(id));
            if (sourceIndex === -1) return prev;

            const [movedItem] = current.splice(sourceIndex, 1);
            const insertIndex = Math.min(Math.max(nextNumber - 1, 0), current.length);
            current.splice(insertIndex, 0, movedItem);
            const reordered = current.map((item, index) => ({ ...item, sort_order: index + 1 }));
            persistAccountOrder(reordered);
            return reordered;
        });
    };

    const resetToNew = () => {
        setEditingId(null);
        setForm(initialAccount);
        setSavedForm(initialAccount);
    };

    const formatIban = (value = '') => String(value).replace(/\s+/g, '').toUpperCase();

    const groupCode = (value = '') => {
        const clean = formatIban(value);
        return clean ? clean.replace(/(.{4})/g, '$1 ').trim() : '';
    };

    if (loading) {
        return <div className="page"><div className="card"><p>YÃ¼kleniyor...</p></div></div>;
    }

    const previewBank = form.bank_name.trim();
    const previewHolder = form.account_holder.trim();
    const previewAccount = form.account_number.trim() ? groupCode(form.account_number) : '';
    const previewIban = form.iban.trim() ? groupCode(form.iban) : '';
    const selectedBankMeta = BANK_META[form.bank_name] || null;
    const currentAccLen = accLengthFor(form.bank_name);

    const handleCopyIban = async () => {
        try {
            await navigator.clipboard.writeText(formatIban(form.iban));
            setCopiedIban(true);
            window.setTimeout(() => setCopiedIban(false), 1500);
        } catch (error) {
            console.error('IBAN copy failed:', error);
        }
    };

    return (
        <div className="page">
            <div className="page-header-row">
                <h2 className="page-title">Banka Hesap NumaralarÄ±</h2>
            </div>

            <div className="branch-layout" style={{ marginBottom: 24 }}>
                <div className="card branch-main-card">
                    <h3 style={{ textAlign: 'center', marginBottom: 18 }}>{editingId ? 'HesabÄ± DÃ¼zenle' : 'Yeni Banka HesabÄ±'}</h3>
                    <form
                        onSubmit={handleSubmit}
                        style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16, width: '100%' }}
                    >
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <span>Banka AdÄ± *</span>
                        <select value={form.bank_name} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} required>
                            <option value="" disabled>Banka seÃ§in</option>
                            {bankOptions.map((bank) => (
                                <option key={bank} value={bank}>{bank}</option>
                            ))}
                            {form.bank_name && !bankOptions.includes(form.bank_name) && (
                                <option value={form.bank_name}>{form.bank_name}</option>
                            )}
                        </select>
                    </label>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <span>Åube</span>
                        <input value={form.branch_name} onChange={(e) => setForm({ ...form, branch_name: e.target.value })} placeholder="Merkez Åubesi" />
                    </label>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <span>Hesap Sahibi *</span>
                        <input value={form.account_holder} onChange={(e) => setForm({ ...form, account_holder: e.target.value })} required />
                    </label>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <span>Hesap NumarasÄ± *</span>
                        <input
                            value={groupCode(form.account_number)}
                            onChange={(e) => setForm({ ...form, account_number: e.target.value.replace(/\s+/g, '').slice(0, currentAccLen) })}
                            placeholder={maskPattern(currentAccLen)}
                            inputMode="numeric"
                            required
                        />
                        {BANK_META[form.bank_name] && (
                            <span className="field-hint">{form.bank_name} iÃ§in {currentAccLen} hane</span>
                        )}
                    </label>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <span>IBAN</span>
                        <input
                            value={groupCode(form.iban)}
                            onChange={(e) => setForm({ ...form, iban: e.target.value.replace(/\s+/g, '').toUpperCase().slice(0, 34) })}
                            placeholder="TR.. .... .... .... .... .... .."
                        />
                    </label>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <span>SWIFT</span>
                        <input value={form.swift} onChange={(e) => setForm({ ...form, swift: e.target.value })} placeholder="TCZBTR2A" />
                    </label>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <span>DÃ¶viz Cinsi</span>
                        <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                            {currencyOptions.map((currency) => (
                                <option key={currency} value={currency}>{currency}</option>
                            ))}
                        </select>
                    </label>
                    <label style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <span>AÃ§Ä±klama</span>
                        <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                    </label>
                </form>
                </div>

                <div className="card branch-location-card">
                    <h3 style={{ textAlign: 'center' }}>Kart Ã–nizleme</h3>
                    <p className="branch-map-hint" style={{ textAlign: 'center', margin: '0 0 18px' }}>Bilgileri yazdÄ±kÃ§a kart canlÄ± olarak doldurulur.</p>

                    <div
                        className="bank-card-preview"
                        style={selectedBankMeta ? { background: `linear-gradient(160deg, rgba(255, 255, 255, 0.14) 0%, rgba(0, 0, 0, 0.3) 100%), ${selectedBankMeta.color}` } : undefined}
                    >
                        <div className="bcp-row">
                            <div className="bcp-bank-side">
                                {selectedBankMeta && (
                                    <img
                                        className="bcp-logo"
                                        src={`https://www.google.com/s2/favicons?domain=${selectedBankMeta.domain}&sz=128`}
                                        alt=""
                                        onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
                                    />
                                )}
                                <span className={`bcp-bank${previewBank ? '' : ' bcp-empty'}`}>{previewBank || 'Banka AdÄ±'}</span>
                            </div>
                            <span className="bcp-currency">{form.currency}</span>
                        </div>

                        <div>
                            <div className="bcp-label">Hesap NumarasÄ±</div>
                            <div className={`bcp-number${previewAccount ? '' : ' bcp-empty'}`}>
                                {previewAccount || maskPattern(currentAccLen)}
                            </div>
                        </div>

                        <div className="bcp-row">
                            <div style={{ minWidth: 0 }}>
                                <div className="bcp-label">Hesap Sahibi</div>
                                <div className={`bcp-holder${previewHolder ? '' : ' bcp-empty'}`}>{previewHolder || 'Ad Soyad / Ãœnvan'}</div>
                            </div>
                            {(form.swift.trim() || form.branch_name.trim()) && (
                                <div style={{ textAlign: 'right' }}>
                                    {form.swift.trim() && (
                                        <>
                                            <div className="bcp-label">SWIFT</div>
                                            <div className="bcp-swift">{form.swift.toUpperCase()}</div>
                                        </>
                                    )}
                                    {form.branch_name.trim() && (
                                        <>
                                            <div className="bcp-label">Åube</div>
                                            <div className="bcp-swift">{form.branch_name}</div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="iban-copy-row">
                        <div style={{ minWidth: 0 }}>
                            <span className="iban-copy-title">IBAN</span>
                            <div className={`iban-copy-value${previewIban ? '' : ' iban-copy-empty'}`}>
                                {previewIban || 'TRâ€¢â€¢ â€¢â€¢â€¢â€¢ â€¢â€¢â€¢â€¢ â€¢â€¢â€¢â€¢ â€¢â€¢â€¢â€¢ â€¢â€¢â€¢â€¢ â€¢â€¢'}
                            </div>
                        </div>
                        {previewIban && (
                            <button type="button" className="map-select-btn" onClick={handleCopyIban}>
                                <Copy size={14} />
                                {copiedIban ? 'KopyalandÄ±' : 'Kopyala'}
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <div className="card">
                <h3>Hesaplar</h3>
                {accounts.length ? (
                    <div className="table-scroll">
                        <table className="bank-accounts-table">
                            <thead>
                                <tr>
                                    <th className="col-sort">SÄ±ra</th>
                                    <th>Banka</th>
                                    <th>Hesap Sahibi</th>
                                    <th>Hesap No / IBAN</th>
                                    <th>DÃ¶viz</th>
                                    <th className="text-center">Durum</th>
                                    <th className="text-center col-actions">Ä°ÅŸlem</th>
                                </tr>
                            </thead>
                            <tbody>
                                {accounts.map((account, index) => (
                                    <tr
                                        key={account.id}
                                        draggable
                                        className={draggedAccountId === account.id ? 'dragging' : ''}
                                        onDragStart={() => setDraggedAccountId(account.id)}
                                        onDragOver={(event) => event.preventDefault()}
                                        onDrop={() => {
                                            moveAccountItem(draggedAccountId, account.id);
                                            setDraggedAccountId(null);
                                        }}
                                        onDragEnd={() => setDraggedAccountId(null)}
                                    >
                                        <td className="col-sort">
                                            <div className="sort-cell">
                                                <GripVertical size={15} className="drag-handle" />
                                                <input
                                                    type="number"
                                                    min="1"
                                                    value={Number(account.sort_order) || index + 1}
                                                    onChange={(e) => handleManualSortChange(account.id, e.target.value)}
                                                    aria-label={`${account.bank_name} sÄ±rasÄ±`}
                                                />
                                            </div>
                                        </td>
                                        <td>
                                            <div className="cell-main">{account.bank_name}</div>
                                            <div className="cell-sub">{account.branch_name || 'â€”'}</div>
                                        </td>
                                        <td>
                                            <div className="cell-main">{account.account_holder || 'â€”'}</div>
                                            {account.description && <div className="cell-sub">{account.description}</div>}
                                        </td>
                                        <td>
                                            <div className="iban-cell">{formatIban(account.iban) || account.account_number}</div>
                                        </td>
                                        <td>{account.currency}</td>
                                        <td className="text-center">
                                            <button
                                                type="button"
                                                className={`badge badge-clickable ${Number(account.status ? 1 : 0) === 1 ? 'badge-success' : ''}`}
                                                title="Durumu deÄŸiÅŸtir"
                                                aria-label={`${account.bank_name} durumunu deÄŸiÅŸtir`}
                                                onClick={() => handleStatusToggle(account)}
                                            >
                                                {Number(account.status ? 1 : 0) === 1 ? 'Aktif' : 'Pasif'}
                                            </button>
                                        </td>
                                        <td className="text-center col-actions">
                                            <button type="button" className="icon-action-btn" title="DÃ¼zenle" aria-label={`${account.bank_name} hesabÄ±nÄ± dÃ¼zenle`} onClick={() => handleEdit(account)}>
                                                <Pencil size={15} />
                                            </button>
                                            <button type="button" className="icon-action-btn danger" title="Sil" aria-label={`${account.bank_name} hesabÄ±nÄ± sil`} onClick={() => handleDelete(account.id)}>
                                                <Trash2 size={15} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <EmptyState title="KayÄ±t BulunamadÄ±" description="HenÃ¼z banka hesabÄ± eklenmemiÅŸ." />
                )}
            </div>

            {isDirty && (
                <FloatingSaveBar
                    visible
                    saving={saving}
                    onSave={() => handleSubmit({ preventDefault: () => { } })}
                    onDiscard={handleDiscard}
                />
            )}

            {editingId && !isDirty && (
                <div className="floating-save-bar">
                    <div className="floating-save-bar__content">
                        <span className="floating-save-bar__message">Bir hesabÄ± dÃ¼zenliyorsunuz</span>
                        <div className="floating-save-bar__actions">
                            <button type="button" className="btn btn-secondary" onClick={resetToNew}>
                                <Pencil size={14} style={{ marginRight: 6 }} />
                                Yeni KayÄ±ta GeÃ§
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <SaveSuccessModal visible={showSuccess} />

            <button type="button" className="trash-fab" title="Geri DÃ¶nÃ¼ÅŸÃ¼m" aria-label="Geri dÃ¶nÃ¼ÅŸÃ¼m kutusunu aÃ§" onClick={openTrash}>
                <Recycle size={20} />
            </button>

            <TrashModal
                visible={showTrash}
                title="Geri DÃ¶nÃ¼ÅŸÃ¼m - Banka HesaplarÄ±"
                items={trashedAccounts}
                getSecondary={(item) => item.account_holder || ''}
                onClose={() => setShowTrash(false)}
                onRestore={handleRestore}
                onPurge={handlePurge}
            />
        </div>
    );
};

export default BankAccountsPage;




