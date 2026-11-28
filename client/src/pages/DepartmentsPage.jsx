import { useEffect, useState } from 'react';
import { Trash2, Pencil, GripVertical, Eye, EyeOff, Recycle } from 'lucide-react';
import api from '../services/api';
import EmptyState from '../components/EmptyState';
import TrashModal from '../components/TrashModal';
import { useConfirm } from '../components/ConfirmModal';
import TranslationInputs from '../components/TranslationInputs';

const initialDepartment = {
    branch_id: '',
    name: '',
    description: '',
    contact_name: '',
    contact_email: '',
    username: '',
    password: '',
    role_id: '',
    status: 1,
    sort_order: 0
};

const DepartmentsPage = () => {
    const [branches, setBranches] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [roles, setRoles] = useState([]);
    const [departmentForm, setDepartmentForm] = useState(initialDepartment);
    const [savedDepartmentForm, setSavedDepartmentForm] = useState(initialDepartment);
    const [translations, setTranslations] = useState({});
    const [editingId, setEditingId] = useState(null);
    const [hasLinkedUser, setHasLinkedUser] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [draggedDepartmentId, setDraggedDepartmentId] = useState(null);
    const [showTrash, setShowTrash] = useState(false);
    const [trashedDepartments, setTrashedDepartments] = useState([]);
    const { confirm } = useConfirm();

    const departmentDirty = JSON.stringify(departmentForm) !== JSON.stringify(savedDepartmentForm);

    const sortedDepartments = (list) => [...list].sort((a, b) => (
        Number(b.status ? 1 : 0) - Number(a.status ? 1 : 0)
        || a.sort_order - b.sort_order
        || a.id - b.id
    ));

    const fetchData = async () => {
        try {
            const token = localStorage.getItem('authToken');
            const response = await api.get('/admin/branches', {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = response.data.data || {};
            setBranches(data.branches || []);
            setDepartments(sortedDepartments(data.departments || []));
        } catch (error) {
            console.error('Departments fetch failed:', error);
        }
    };

    useEffect(() => {
        fetchData();
        const token = localStorage.getItem('authToken');
        api.get('/admin/roles', { headers: { Authorization: `Bearer ${token}` } })
            .then((response) => setRoles(response.data.data || []))
            .catch((error) => {
                console.error('Roles fetch failed:', error);
                setRoles([]);
            });
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const { username, password, role_id, contact_email } = departmentForm;
        const accountIntent = Boolean(username || password || role_id);

        if (accountIntent) {
            if (!username || !role_id) {
                window.alert('KullanÄ±cÄ± hesabÄ± iÃ§in kullanÄ±cÄ± adÄ± ve rol alanlarÄ±nÄ± doldurun.');
                return;
            }
            if (!hasLinkedUser && !password) {
                window.alert('Yeni kullanÄ±cÄ± hesabÄ± oluÅŸturmak iÃ§in parola girmelisiniz.');
                return;
            }
            if (password && password.length < 6) {
                window.alert('Parola en az 6 karakter olmalÄ±dÄ±r.');
                return;
            }
            if (!hasLinkedUser && !contact_email) {
                window.alert('KullanÄ±cÄ± hesabÄ± oluÅŸturmak iÃ§in e-posta alanÄ±nÄ± doldurun.');
                return;
            }
        }

        try {
            const token = localStorage.getItem('authToken');
            const config = {
                headers: { Authorization: `Bearer ${token}` }
            };

            if (editingId) {
                await api.put(`/admin/branches/departments/${editingId}`, { ...departmentForm, translations }, config);
                setEditingId(null);
                setHasLinkedUser(false);
                setDepartmentForm(initialDepartment);
                setSavedDepartmentForm(initialDepartment);
                setTranslations({});
            } else {
                await api.post('/admin/branches/departments', { ...departmentForm, translations }, config);
                setDepartmentForm(initialDepartment);
                setSavedDepartmentForm(initialDepartment);
                setTranslations({});
            }

            fetchData();
        } catch (error) {
            console.error('Department save failed:', error);
            window.alert(error.response?.data?.message || 'Departman kaydedilirken bir hata oluÅŸtu.');
        }
    };

    const buildFormFromDepartment = (department) => ({
        branch_id: String(department.branch_id || ''),
        name: department.name || '',
        description: department.description || '',
        contact_name: department.contact_name || '',
        contact_email: department.contact_email || '',
        username: department.user_username || '',
        password: '',
        role_id: String(department.user_role_id || ''),
        status: department.status ? 1 : 0,
        sort_order: Number(department.sort_order) || 0
    });

    const handleEdit = (department) => {
        setEditingId(department.id);
        setHasLinkedUser(Boolean(department.user_username));
        setDepartmentForm(buildFormFromDepartment(department));
        setSavedDepartmentForm(buildFormFromDepartment(department));
        setTranslations(department.translations || {});
    };

    const handleDelete = async (id) => {
        const confirmed = await confirm({
            title: 'DepartmanÄ± sil?',
            message: 'Departman Ã§Ã¶p kutusuna taÅŸÄ±nacak. Geri dÃ¶nÃ¼ÅŸÃ¼m kutusundan geri yÃ¼kleyebilirsiniz. Silmek istediÄŸinize emin misiniz?',
            confirmText: 'Sil',
            cancelText: 'Ä°ptal',
            variant: 'danger'
        });

        if (!confirmed) return;

        try {
            const token = localStorage.getItem('authToken');
            await api.delete(`/admin/branches/departments/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (editingId === id) {
                setEditingId(null);
                setHasLinkedUser(false);
                setDepartmentForm(initialDepartment);
                setSavedDepartmentForm(initialDepartment);
                setTranslations({});
            }

            fetchData();
        } catch (error) {
            console.error('Department delete failed:', error);
        }
    };

    const handleStatusToggle = async (department) => {
        const nextStatus = Number(department.status ? 1 : 0) === 1 ? 0 : 1;

        try {
            const token = localStorage.getItem('authToken');
            await api.put(`/admin/branches/departments/${department.id}/status`, { status: nextStatus }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setDepartments((prev) => sortedDepartments(prev.map((item) => (
                item.id === department.id ? { ...item, status: nextStatus } : item
            ))));
        } catch (error) {
            console.error('Department status update failed:', error);
        }
    };

    const persistDepartmentOrder = async (orderedItems) => {
        try {
            const token = localStorage.getItem('authToken');
            await api.put('/admin/branches/departments/reorder', {
                items: orderedItems.map((item, index) => ({ id: item.id, sort_order: index + 1 }))
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
        } catch (error) {
            console.error('Department reorder failed:', error);
        }
    };

    const moveDepartmentItem = (sourceId, targetId) => {
        if (!sourceId || !targetId || String(sourceId) === String(targetId)) return;

        setDepartments((prev) => {
            const next = [...prev];
            const sourceIndex = next.findIndex((item) => String(item.id) === String(sourceId));
            const targetIndex = next.findIndex((item) => String(item.id) === String(targetId));

            if (sourceIndex === -1 || targetIndex === -1) return prev;

            const [movedItem] = next.splice(sourceIndex, 1);
            next.splice(targetIndex, 0, movedItem);
            const reordered = next.map((item, index) => ({ ...item, sort_order: index + 1 }));
            persistDepartmentOrder(reordered);
            return reordered;
        });
    };

    const handleManualSortChange = (id, value) => {
        const nextNumber = Number(value);
        if (!Number.isFinite(nextNumber) || nextNumber < 1) return;

        setDepartments((prev) => {
            const current = [...prev];
            const sourceIndex = current.findIndex((item) => String(item.id) === String(id));
            if (sourceIndex === -1) return prev;

            const [movedItem] = current.splice(sourceIndex, 1);
            const insertIndex = Math.min(Math.max(nextNumber - 1, 0), current.length);
            current.splice(insertIndex, 0, movedItem);
            const reordered = current.map((item, index) => ({ ...item, sort_order: index + 1 }));
            persistDepartmentOrder(reordered);
            return reordered;
        });
    };

    const openTrash = async () => {
        try {
            const token = localStorage.getItem('authToken');
            const response = await api.get('/admin/branches/departments/trash', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTrashedDepartments(response.data.data || []);
            setShowTrash(true);
        } catch (error) {
            console.error('Trashed departments fetch failed:', error);
        }
    };

    const handleRestoreDepartment = async (department) => {
        try {
            const token = localStorage.getItem('authToken');
            await api.post(`/admin/branches/departments/${department.id}/restore`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTrashedDepartments((prev) => prev.filter((item) => item.id !== department.id));
            fetchData();
        } catch (error) {
            console.error('Department restore failed:', error);
        }
    };

    const handlePurgeDepartment = async (department) => {
        const confirmed = await confirm({
            title: 'KalÄ±cÄ± olarak sil?',
            message: `"${department.name}" departmanÄ± Ã§Ã¶p kutusundan kalÄ±cÄ± olarak silinecek. Bu iÅŸlem geri alÄ±namaz.`,
            confirmText: 'KalÄ±cÄ± Sil',
            cancelText: 'Ä°ptal',
            variant: 'danger'
        });

        if (!confirmed) return;

        try {
            const token = localStorage.getItem('authToken');
            await api.delete(`/admin/branches/departments/${department.id}/purge`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTrashedDepartments((prev) => prev.filter((item) => item.id !== department.id));
        } catch (error) {
            console.error('Department purge failed:', error);
        }
    };

    const resetForm = () => {
        setDepartmentForm(savedDepartmentForm);
    };

    return (
        <div className="page">
            <h2>Departman YÃ¶netimi</h2>

            <form onSubmit={handleSubmit} className="dept-form-layout">
                <div className="card">
                    <h3 style={{ textAlign: 'center', marginBottom: 18 }}>{editingId ? 'DepartmanÄ± DÃ¼zenle' : 'Departman Ekle'}</h3>
                    <div className="dept-fields-grid">
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <span>Åube *</span>
                            <select value={departmentForm.branch_id} onChange={(e) => setDepartmentForm({ ...departmentForm, branch_id: e.target.value })} required>
                                <option value="">Åube SeÃ§</option>
                                {branches.map((branch) => (
                                    <option key={branch.id} value={branch.id}>{branch.name}</option>
                                ))}
                            </select>
                        </label>
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <span>Departman AdÄ± *</span>
                            <input placeholder="Ã–rn. Muhasebe" value={departmentForm.name} onChange={(e) => setDepartmentForm({ ...departmentForm, name: e.target.value })} required />
                        </label>
                        <TranslationInputs
                            getValue={(code) => translations[code]?.name || ''}
                            onChange={(code, value) => setTranslations((prev) => ({ ...prev, [code]: { ...(prev[code] || {}), name: value } }))}
                        />
                        <label style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <span>AÃ§Ä±klama</span>
                            <input placeholder="KÄ±sa aÃ§Ä±klama" value={departmentForm.description} onChange={(e) => setDepartmentForm({ ...departmentForm, description: e.target.value })} />
                        </label>
                        <TranslationInputs
                            getValue={(code) => translations[code]?.description || ''}
                            onChange={(code, value) => setTranslations((prev) => ({ ...prev, [code]: { ...(prev[code] || {}), description: value } }))}
                        />
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <span>Ad Soyad</span>
                            <input placeholder="Yetkili kiÅŸi adÄ± soyadÄ±" value={departmentForm.contact_name} onChange={(e) => setDepartmentForm({ ...departmentForm, contact_name: e.target.value })} />
                        </label>
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <span>E-posta</span>
                            <input type="email" placeholder="ornek@sirket.com" value={departmentForm.contact_email} onChange={(e) => setDepartmentForm({ ...departmentForm, contact_email: e.target.value })} />
                        </label>
                    </div>
                </div>

                <div className="card dept-card-user">
                    <h3 style={{ textAlign: 'center', marginBottom: 18 }}>KullanÄ±cÄ± Bilgileri</h3>
                    <div className="dept-fields-grid dept-fields-grid--single">
                        <p className="form-section-hint">
                            Bu alanlarÄ± doldurursanÄ±z departmana baÄŸlÄ±, panelde oturum aÃ§abilen gerÃ§ek bir kullanÄ±cÄ± hesabÄ± oluÅŸturulur.
                            {hasLinkedUser && ' Bu departmana baÄŸlÄ± bir hesap zaten var; parolayÄ± boÅŸ bÄ±rakÄ±rsanÄ±z deÄŸiÅŸmez.'}
                        </p>
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <span>KullanÄ±cÄ± AdÄ±</span>
                            <input placeholder="Ã–rn. muhasebe_user" autoComplete="off" value={departmentForm.username} onChange={(e) => setDepartmentForm({ ...departmentForm, username: e.target.value })} />
                        </label>
                        <div className="dept-user-row">
                            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <span>Parola</span>
                                <div className="input-with-icon">
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder={hasLinkedUser ? 'DeÄŸiÅŸtirmek iÃ§in yazÄ±n' : 'En az 6 karakter'}
                                        autoComplete="new-password"
                                        value={departmentForm.password}
                                        onChange={(e) => setDepartmentForm({ ...departmentForm, password: e.target.value })}
                                    />
                                    <button
                                        type="button"
                                        className="input-icon-btn"
                                        title={showPassword ? 'ParolayÄ± gizle' : 'ParolayÄ± gÃ¶ster'}
                                        aria-label={showPassword ? 'ParolayÄ± gizle' : 'ParolayÄ± gÃ¶ster'}
                                        onClick={() => setShowPassword((prev) => !prev)}
                                    >
                                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </label>
                            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <span>Rol</span>
                                <select value={departmentForm.role_id} onChange={(e) => setDepartmentForm({ ...departmentForm, role_id: e.target.value })}>
                                    <option value="">Rol SeÃ§</option>
                                    {roles.map((role) => (
                                        <option key={role.id} value={role.id}>{role.name}</option>
                                    ))}
                                </select>
                            </label>
                        </div>
                    </div>
                </div>
            </form>

            <div className="card">
                <h3>Departmanlar</h3>
                {departments.length ? (
                    <div className="table-scroll">
                        <table className="departments-table">
                            <thead>
                                <tr>
                                    <th className="col-sort">SÄ±ra</th>
                                    <th>Åube</th>
                                    <th>Departman</th>
                                    <th>AÃ§Ä±klama</th>
                                    <th>Yetkili</th>
                                    <th>KullanÄ±cÄ±</th>
                                    <th className="text-center">Durum</th>
                                    <th className="text-center col-actions">Ä°ÅŸlem</th>
                                </tr>
                            </thead>
                            <tbody>
                                {departments.map((department, index) => {
                                    const branchName = branches.find((b) => b.id === department.branch_id)?.name || 'â€”';
                                    return (
                                        <tr
                                            key={department.id}
                                            draggable
                                            className={draggedDepartmentId === department.id ? 'dragging' : ''}
                                            onDragStart={() => setDraggedDepartmentId(department.id)}
                                            onDragOver={(event) => event.preventDefault()}
                                            onDrop={() => {
                                                moveDepartmentItem(draggedDepartmentId, department.id);
                                                setDraggedDepartmentId(null);
                                            }}
                                            onDragEnd={() => setDraggedDepartmentId(null)}
                                        >
                                            <td className="col-sort">
                                                <div className="sort-cell">
                                                    <GripVertical size={15} className="drag-handle" />
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        value={Number(department.sort_order) || index + 1}
                                                        onChange={(e) => handleManualSortChange(department.id, e.target.value)}
                                                        aria-label={`${department.name} sÄ±rasÄ±`}
                                                    />
                                                </div>
                                            </td>
                                            <td>{branchName}</td>
                                            <td>
                                                <div className="cell-main">{department.name}</div>
                                            </td>
                                            <td>{department.description || 'â€”'}</td>
                                            <td>
                                                <div className="cell-main">{department.contact_name || 'â€”'}</div>
                                                {department.contact_email && <div className="cell-sub">{department.contact_email}</div>}
                                            </td>
                                            <td>
                                                <div className="cell-main">{department.user_username || 'â€”'}</div>
                                                {department.user_role_name && <div className="cell-sub">{department.user_role_name}</div>}
                                            </td>
                                            <td className="text-center">
                                                <button
                                                    type="button"
                                                    className={`badge badge-clickable ${Number(department.status ? 1 : 0) === 1 ? 'badge-success' : ''}`}
                                                    title="Durumu deÄŸiÅŸtir"
                                                    aria-label={`${department.name} durumunu deÄŸiÅŸtir`}
                                                    onClick={() => handleStatusToggle(department)}
                                                >
                                                    {Number(department.status ? 1 : 0) === 1 ? 'Aktif' : 'Pasif'}
                                                </button>
                                            </td>
                                            <td className="text-center col-actions">
                                                <button type="button" className="icon-action-btn" title="DÃ¼zenle" aria-label={`${department.name} departmanÄ±nÄ± dÃ¼zenle`} onClick={() => handleEdit(department)}>
                                                    <Pencil size={15} />
                                                </button>
                                                <button type="button" className="icon-action-btn danger" title="Sil" aria-label={`${department.name} departmanÄ±nÄ± sil`} onClick={() => handleDelete(department.id)}>
                                                    <Trash2 size={15} />
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <EmptyState title="KayÄ±t BulunamadÄ±" description="HenÃ¼z departman eklenmemiÅŸ." />
                )}
            </div>

            {departmentDirty && (
                <div className="floating-save-bar">
                    <div className="floating-save-bar__content">
                        <span className="floating-save-bar__message">KaydedilmemiÅŸ deÄŸiÅŸiklikleriniz var</span>
                        <div className="floating-save-bar__actions">
                            <button type="button" className="btn btn-ghost" onClick={resetForm}>VazgeÃ§</button>
                            <button type="button" className="btn" onClick={() => handleSubmit({ preventDefault: () => { } })}>DeÄŸiÅŸiklikleri Kaydet</button>
                        </div>
                    </div>
                </div>
            )}

            <button type="button" className="trash-fab" title="Geri DÃ¶nÃ¼ÅŸÃ¼m" aria-label="Geri dÃ¶nÃ¼ÅŸÃ¼m kutusunu aÃ§" onClick={openTrash}>
                <Recycle size={20} />
            </button>

            <TrashModal
                visible={showTrash}
                title="Geri DÃ¶nÃ¼ÅŸÃ¼m - Departmanlar"
                items={trashedDepartments}
                getSecondary={(item) => item.branch_name || ''}
                onClose={() => setShowTrash(false)}
                onRestore={handleRestoreDepartment}
                onPurge={handlePurgeDepartment}
            />
        </div>
    );
};

export default DepartmentsPage;




