import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api from '../services/api';
import { useConfirm } from '../components/ConfirmModal';

const defaultForm = {
    first_name: '',
    last_name: '',
    username: '',
    email: '',
    phone: '',
    password: '',
    role_id: '',
    branch_id: '',
    department_id: '',
    status: true
};

const UsersPage = () => {
    const [users, setUsers] = useState([]);
    const [roles, setRoles] = useState([]);
    const [branches, setBranches] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [form, setForm] = useState(defaultForm);
    const [editingId, setEditingId] = useState(null);
    const { confirm } = useConfirm();

    const loadData = async () => {
        const [usersRes, rolesRes, branchesRes] = await Promise.all([
            api.get('/admin/users'),
            api.get('/admin/roles'),
            api.get('/admin/branches')
        ]);

        setUsers(usersRes.data.data || []);
        setRoles(rolesRes.data.data || []);
        setBranches(branchesRes.data.data?.branches || []);
        setDepartments(branchesRes.data.data?.departments || []);
    };

    useEffect(() => {
        loadData();
    }, []);

    const resetForm = () => {
        setForm(defaultForm);
        setEditingId(null);
    };

    const handleEdit = (user) => {
        setForm({
            first_name: user.first_name || '',
            last_name: user.last_name || '',
            username: user.username || '',
            email: user.email || '',
            phone: user.phone || '',
            password: '',
            role_id: user.role_id ? String(user.role_id) : '',
            branch_id: user.branch_id ? String(user.branch_id) : '',
            department_id: user.department_id ? String(user.department_id) : '',
            status: Boolean(user.status)
        });
        setEditingId(user.id);
    };

    const handleDelete = async (user) => {
        const confirmed = await confirm({
            title: 'Kullanıcı Silme',
            message: `${user.first_name} ${user.last_name} kullanıcısını silmek istediğinizden emin misiniz?`,
            confirmText: 'Sil',
            cancelText: 'İptal'
        });
        if (!confirmed) return;
        await api.delete(`/admin/users/${user.id}`);
        toast.success('Kullanıcı silindi.');
        loadData();
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        const payload = { ...form, status: form.status ? 1 : 0 };
        if (editingId) {
            const { password, ...updatePayload } = payload;
            await api.put(`/admin/users/${editingId}`, updatePayload);
            toast.success('Kullanıcı güncellendi.');
        } else {
            await api.post('/admin/users', payload);
            toast.success('Kullanıcı başarıyla eklendi.');
        }
        resetForm();
        loadData();
    };

    const resetPassword = async (id) => {
        const password = prompt('Yeni şifre girin:');
        if (!password) return;
        const confirmed = await confirm({
            title: 'Şifre Sıfırlama',
            message: 'Seçili kullanıcının şifresini sıfırlamak istediğinizden emin misiniz?',
            confirmText: 'Sıfırla',
            cancelText: 'İptal'
        });

        if (!confirmed) return;

        await api.post(`/admin/users/${id}/reset-password`, { password });
        toast.success('Şifre güncellendi.');
    };

    return (
        <div className="page" style={{ display: 'block', minHeight: 'auto' }}>
            <h2>Kullanıcı Yönetimi</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 20 }}>
                <div className="card">
                    <h3>Kullanıcı Listesi</h3>
                    <div style={{ display: 'grid', gap: 10 }}>
                        {users.map((user) => (
                            <div key={user.id} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 12 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
                                    <strong>{user.first_name} {user.last_name}</strong>
                                    <span style={{ fontSize: 12, color: '#475569' }}>{user.status ? 'Aktif' : 'Pasif'}</span>
                                </div>
                                <div style={{ color: '#475569', fontSize: 12 }}>{user.username} · {user.email} · {user.role_name || 'Rol yok'}</div>
                                <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                                    <button className="btn" type="button" onClick={() => handleEdit(user)}>Düzenle</button>
                                    <button className="btn" type="button" onClick={() => resetPassword(user.id)}>Şifre Sıfırla</button>
                                    <button className="btn btn-danger" type="button" onClick={() => handleDelete(user)}>Sil</button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <form className="card" onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
                    <h3>{editingId ? 'Kullanıcıyı Düzenle' : 'Yeni Kullanıcı'}</h3>
                    <input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} placeholder="Ad" />
                    <input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} placeholder="Soyad" />
                    <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="Kullanıcı adı" />
                    <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="E-posta" />
                    <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Telefon" />
                    <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={editingId ? 'Şifre (boş bırakılırsa değişmez)' : 'Şifre'} />
                    <select value={form.role_id} onChange={(e) => setForm({ ...form, role_id: e.target.value })}>
                        <option value="">Rol seçin</option>
                        {roles.map((role) => (
                            <option key={role.id} value={role.id}>{role.name}</option>
                        ))}
                    </select>
                    <select value={form.branch_id} onChange={(e) => setForm({ ...form, branch_id: e.target.value })}>
                        <option value="">Şube seçin</option>
                        {branches.map((branch) => (
                            <option key={branch.id} value={branch.id}>{branch.name}</option>
                        ))}
                    </select>
                    <select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })}>
                        <option value="">Departman seçin</option>
                        {departments.map((department) => (
                            <option key={department.id} value={department.id}>{department.name}</option>
                        ))}
                    </select>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <input type="checkbox" checked={form.status} onChange={(e) => setForm({ ...form, status: e.target.checked })} />
                        Aktif mi?
                    </label>
                    <button className="btn" type="submit">{editingId ? 'Güncelle' : 'Kaydet'}</button>
                    {editingId && (
                        <button className="btn" type="button" onClick={resetForm}>İptal</button>
                    )}
                </form>
            </div>
        </div>
    );
};

export default UsersPage;
