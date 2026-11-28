import axios from 'axios';
import { toast } from 'react-toastify';
import { mockRequest } from './mockApi';

const USE_MOCK = !import.meta.env.VITE_API_URL;

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
    timeout: 15000
});

export const getApiOrigin = () => String(import.meta.env.VITE_API_URL || 'http://localhost:5000/api')
    .replace(/\/api\/?$/, '');

export const resolveAssetUrl = (url) => {
    if (!url) return '';
    if (/^(https?:\/\/|data:|blob:)/i.test(url)) return url;
    if (USE_MOCK) {
        // Static demo: local /uploads files are not available on GitHub Pages.
        if (url.startsWith('/uploads')) return '';
        const base = import.meta.env.BASE_URL || '/';
        return `${base}${url.replace(/^\/+/, '')}`;
    }
    return `${getApiOrigin()}${url.startsWith('/') ? '' : '/'}${url}`;
};

if (USE_MOCK) {
    api.defaults.adapter = (config) => mockRequest(config);
}

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('authToken');
    const language = localStorage.getItem('appLanguage') || 'tr';
    if (token) config.headers.Authorization = `Bearer ${token}`;
    config.headers['Accept-Language'] = language;
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const message = error?.response?.data?.message || 'İşlem sırasında bir hata oluştu.';
        if (error?.response?.status === 401) {
            localStorage.removeItem('authToken');
            localStorage.removeItem('authUser');
            const base = import.meta.env.BASE_URL || '/';
            window.location.href = `${base}login`;
        }
        if (error?.response?.status !== 401) toast.error(message);
        return Promise.reject(error);
    }
);

export default api;
