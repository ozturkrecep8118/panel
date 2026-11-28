import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const { setUser } = useAuth();
    const [form, setForm] = useState({ username: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const response = await api.post('/auth/login', form);
            const { token, user } = response.data;

            localStorage.setItem('authToken', token);
            localStorage.setItem('authUser', JSON.stringify(user));
            setUser(user);
            navigate('/admin/dashboard');
        } catch (err) {
            const message = err?.response?.data?.message || 'Giri┼ş ba┼şar─▒s─▒z oldu.';
            setError(message);
            toast.error(message);
        } finally {
            setLoading(false);
        }
    };

    const handleLanguageChange = (lang) => {
        i18n.changeLanguage(lang);
        localStorage.setItem('appLanguage', lang);
        document.documentElement.lang = lang;
    };

    return (
        <div className="page auth-page">
            <div className="card form-box">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="Admin Panel" style={{ width: 56, height: 56, objectFit: 'contain' }} />
                    <select
                        value={i18n.language || 'tr'}
                        onChange={(e) => handleLanguageChange(e.target.value)}
                        style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--input-bg)' }}
                    >
                        <option value="tr">TR</option>
                        <option value="en">EN</option>
                    </select>
                </div>
                <h2>{t('auth.login')}</h2>

                {error && (
                    <div style={{ background: '#fee2e2', color: '#991b1b', border: '1px solid #fecaca', padding: '10px 12px', borderRadius: 8 }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <input
                        type="text"
                        name="username"
                        value={form.username}
                        onChange={handleChange}
                        placeholder={t('auth.username')}
                    />
                    <input
                        type="password"
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        placeholder={t('auth.password')}
                    />
                    <button className="btn" type="submit" disabled={loading}>
                        {loading ? t('auth.loading') : t('auth.submit')}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default LoginPage;
