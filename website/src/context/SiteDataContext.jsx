import { createContext, useContext, useEffect, useState } from 'react';
import { getSiteData } from '../api';
import { fallbackData } from '../fallback';

const mergeLanding = (base, saved) => {
  const source = saved && typeof saved === 'object' ? saved : {};
  return {
    ...base,
    ...source,
    brand: { ...base.brand, ...(source.brand || {}) },
    hero: { ...base.hero, ...(source.hero || {}) },
    features: { ...base.features, ...(source.features || {}) },
    how: { ...base.how, ...(source.how || {}) },
    portfolio: { ...base.portfolio, ...(source.portfolio || {}) },
    gallery: { ...base.gallery, ...(source.gallery || {}) },
    team: { ...base.team, ...(source.team || {}) },
    blog: { ...base.blog, ...(source.blog || {}) },
    pricing: { ...base.pricing, ...(source.pricing || {}) },
    faq: { ...base.faq, ...(source.faq || {}) },
    cta: { ...base.cta, ...(source.cta || {}) },
    contact: { ...base.contact, ...(source.contact || {}) },
    footer: { ...base.footer, ...(source.footer || {}) }
  };
};

const normalizeData = (payload) => {
  const source = payload && typeof payload === 'object' ? payload : {};
  return {
    settings: { ...fallbackData.settings, ...(source.settings || {}) },
    landing: mergeLanding(fallbackData.landing, source.landing),
    social: Array.isArray(source.social) ? source.social : fallbackData.social,
    sliders: Array.isArray(source.sliders) ? source.sliders : [],
    gallery: Array.isArray(source.gallery) ? source.gallery : fallbackData.gallery,
    properties: Array.isArray(source.properties) ? source.properties : fallbackData.properties,
    projects: Array.isArray(source.projects) ? source.projects : [],
    partners: Array.isArray(source.partners) ? source.partners : fallbackData.partners,
    blogs: Array.isArray(source.blogs) ? source.blogs : fallbackData.blogs,
    team: Array.isArray(source.team) ? source.team : fallbackData.team,
    faqs: Array.isArray(source.faqs) ? source.faqs : fallbackData.faqs,
    pages: Array.isArray(source.pages) ? source.pages : []
  };
};

export const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' }).format(date);
};

export const propertyTypeLabel = (value) => {
  if (value === 'satilik') return 'Satılık';
  if (value === 'kiralik') return 'Kiralık';
  return value || 'Portföy';
};

export const statusLabel = (value) => {
  if (value === 'tamamlandi') return 'Tamamlandı';
  if (value === 'teslim') return 'Teslime Hazır';
  if (value === 'yeni') return 'Yeni';
  return '';
};

const SiteDataContext = createContext({ data: fallbackData, loading: true });

export const SiteDataProvider = ({ children }) => {
  const [data, setData] = useState(fallbackData);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getSiteData()
      .then((payload) => {
        if (!active) return;
        setData(normalizeData(payload?.data));
      })
      .catch((error) => {
        console.warn('Site içeriği yüklenemedi, varsayılan içerik gösteriliyor:', error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <SiteDataContext.Provider value={{ data, loading }}>
      {children}
    </SiteDataContext.Provider>
  );
};

export const useSiteData = () => useContext(SiteDataContext);
