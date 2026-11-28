const API_BASE = import.meta.env.VITE_API_URL || '';

export const assetUrl = (path) => {
  if (!path) return '';
  if (/^https?:\/\//i.test(path) || /^data:/i.test(path) || /^blob:/i.test(path)) return path;
  if (path.startsWith('/uploads')) return path; // proxied by Vite / served by backend
  if (API_BASE) return `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`;
  return path.startsWith('/') ? path : `/${path}`;
};

const request = async (path, options = {}) => {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.message || 'İstek sırasında bir hata oluştu.');
  }
  return payload;
};

export const getSiteData = () => request('/api/public/site');

export const getPageBySlug = (slug) => request(`/api/public/pages/${encodeURIComponent(slug)}`);

export const sendContactMessage = (body) =>
  request('/api/public/contact', { method: 'POST', body: JSON.stringify(body) });

export const subscribeNewsletter = (body) =>
  request('/api/public/newsletter', { method: 'POST', body: JSON.stringify(body) });
