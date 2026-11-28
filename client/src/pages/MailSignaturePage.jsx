import { useState, useRef, useCallback, useEffect, useMemo, useLayoutEffect } from 'react';
import { toast } from 'react-toastify';
import { Download, Copy, Eye, PenTool, Trash2, Plus, ChevronDown, ChevronUp, Settings2, ToggleLeft, ToggleRight, User, Briefcase, Building2, Tag, Phone, Share2, Globe, Upload, Square, Circle, Sun, Moon, FileText } from 'lucide-react';
import { FaInstagram, FaFacebookF, FaLinkedinIn, FaYoutube } from 'react-icons/fa';
import { SiX } from 'react-icons/si';
import api from '../services/api';
import { DEFAULT_THEME, normalizeHexColor } from '../utils/theme';

const SITE_LOGO_FALLBACK = `${import.meta.env.BASE_URL}logo.svg`;

const SIDE_LOGO_OPTIONS = [
    { key: 'logo_light', label: 'Açık Zemin', desc: 'Site Ayarlar?ındaki açık zemin logosu', icon: Sun },
    { key: 'logo_dark', label: 'Koyu Zemin', desc: 'Site Ayarlar?ındaki koyu zemin logosu', icon: Moon }
];

const defaultSignature = {
    full_name: '',
    job_title: '',
    company: '',
    phone: '',
    email: '',
    website: '',
    address: '',
    slogan: '',
    social_links: []
};

const SOCIAL_PRESETS = [
    { key: 'linkedin', label: 'LinkedIn', placeholder: 'linkedin.com/in/kullanici', icon: FaLinkedinIn },
    { key: 'twitter', label: 'X (Twitter)', placeholder: 'x.com/kullanici', icon: SiX },
    { key: 'instagram', label: 'Instagram', placeholder: 'instagram.com/kullanici', icon: FaInstagram },
    { key: 'facebook', label: 'Facebook', placeholder: 'facebook.com/kullanici', icon: FaFacebookF },
    { key: 'youtube', label: 'YouTube', placeholder: 'youtube.com/@kullanici', icon: FaYoutube }
];

const ROW_ORDER = ['name', 'title', 'company', 'slogan', 'contacts', 'social'];

const ROW_DEFS = {
    name: { label: 'İsim', icon: User },
    title: { label: 'Unvan', icon: Briefcase },
    company: { label: 'Şirket', icon: Building2 },
    slogan: { label: 'Slogan', icon: Tag },
    contacts: { label: 'İletişim', icon: Phone },
    social: { label: 'Sosyal Medya', icon: Share2 }
};

const globeSvg = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;margin-right:5px;"><circle cx="12" cy="12" r="10"></circle><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"></path><path d="M2 12h20"></path></svg>`;

const phoneSvg = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;margin-right:5px;"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;

const mailSvg = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;margin-right:5px;"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`;

const locSvg = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;margin-right:5px;"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;

const SIG_SOCIAL_PATHS = {
    linkedin: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z',
    twitter: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
    instagram: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z',
    facebook: 'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z',
    youtube: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z'
};

const sigSvgIcon = (key, size, color) => {
    const path = SIG_SOCIAL_PATHS[key];
    if (!path) return '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" fill="${color}" style="display:block;vertical-align:middle;"><path d="${path}"/></svg>`;
};

const hexToRgba = (hex, alpha) => {
    const body = (normalizeHexColor(hex || '#6366f1') || '').replace('#', '');
    if (!/^[0-9a-fA-F]{6}$/.test(body)) return `rgba(99, 102, 241, ${alpha})`;
    const r = parseInt(body.slice(0, 2), 16);
    const g = parseInt(body.slice(2, 4), 16);
    const b = parseInt(body.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const sigSocialChip = (key, url, color, fontSize, gap) => {
    const size = Math.max(22, Math.round(fontSize) + 14);
    return `<a href="${normalizeUrlStatic(url)}" target="_blank" class="csoc" style="display:inline-flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:50%;background:${hexToRgba(color, 0.14)};color:${color};text-decoration:none;margin:0 ${Math.round(gap / 2)}px;vertical-align:middle;">${sigSvgIcon(key, Math.max(10, Math.round(size * 0.5)), 'currentColor')}</a>`;
};

const tplSocialRow = (color, fontSize = 13) => [
    ['linkedin', 'https://www.linkedin.com/company/company'],
    ['instagram', 'https://www.instagram.com/company'],
    ['twitter', 'https://x.com/company']
].map(([key, url]) => sigSocialChip(key, url, color, fontSize, 8)).join('');

const tplSocialCol = (color, fontSize = 13) => `<div style="display:flex;flex-direction:column;align-items:center;width:100%;">${[
    ['linkedin', 'https://www.linkedin.com/company/company'],
    ['instagram', 'https://www.instagram.com/company'],
    ['twitter', 'https://x.com/company']
].map(([key, url], i, arr) => {
    const chip = sigSocialChip(key, url, color, fontSize, 0);
    if (i === arr.length - 1) return chip;
    return `${chip}<div style="width:1.5px;height:10px;background:#cbd5e1;border-radius:2px;margin:5px auto;"></div>`;
}).join('')}</div>`;

const PREVIEW_BACKDROPS = [
    { key: 'kart', label: 'Beyaz kart', desc: 'Beyaz arka planlı kart görünümü', icon: Square },
    { key: 'saf', label: 'Şeffaf', desc: 'Arka plan olmadan temiz görünüm', icon: Circle },
    { key: 'gri', label: 'Açık', desc: 'E-posta kutusu gibi açık zemin', icon: Sun },
    { key: 'koyu', label: 'Koyu', desc: 'Koyu pano görünümü', icon: Moon }
];

const TEMPLATE_STORE_KEY = 'mail_sig_templates';

const normalizeUrlStatic = (url) => {
    const s = String(url || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    return 'https://' + s;
};

const SOCIAL_HOSTS = [
    { key: 'linkedin', re: /(^|\.)linkedin\.com/i },
    { key: 'twitter', re: /(^|\.)(x\.com|twitter\.com)/i },
    { key: 'instagram', re: /(^|\.)instagram\.com/i },
    { key: 'facebook', re: /(^|\.)(facebook\.com|fb\.com)/i },
    { key: 'youtube', re: /(^|\.)youtube\.com/i }
];

const fillTemplateHtml = (html, sig, logoUrl, ov = {}) => {
    if (!html || typeof html !== 'string') return { html: '', body: '' };
    let doc;
    try {
        doc = new DOMParser().parseFromString(html, 'text/html');
    } catch (_) {
        return { html, body: html };
    }
    doc.querySelectorAll('script, iframe, object, embed, link, title').forEach((el) => el.remove());
    doc.querySelectorAll('*').forEach((el) => {
        [...el.attributes].forEach((attr) => {
            if (/^on/i.test(attr.name)) el.removeAttribute(attr.name);
        });
    });

    doc.querySelectorAll('img').forEach((img) => {
        const src = img.getAttribute('src') || '';
        if (img.hasAttribute('data-sig-logo') || src === SITE_LOGO_FALLBACK) {
            img.setAttribute('src', logoUrl || SITE_LOGO_FALLBACK);
        }
    });

    doc.querySelectorAll('a[href]').forEach((a) => {
        const href = a.getAttribute('href') || '';
        if (/^mailto:/i.test(href)) {
            if (sig.email) a.setAttribute('href', `mailto:${sig.email}`);
            return;
        }
        const matched = SOCIAL_HOSTS.find((m) => m.re.test(href));
        if (matched) {
            const ours = (sig.social_links || []).find((s) => s.key === matched.key);
            if (ours && ours.url) a.setAttribute('href', normalizeUrlStatic(ours.url));
            else a.removeAttribute('href');
            return;
        }
        if (sig.website && !href.startsWith('#')) {
            a.setAttribute('href', normalizeUrlStatic(sig.website));
            const display = String(sig.website || '').replace(/^https?:\/\//i, '').replace(/\/+$/, '').trim();
            const tv = a.querySelector('[data-val]');
            if (display) { if (tv) tv.textContent = display; else a.textContent = display; }
        }
    });

    const setContactText = (el, val) => {
        const target = el.querySelector('[data-val]');
        if (target) target.textContent = val;
        else if (el.tagName === 'A') el.textContent = val;
    };
    if (ov.showContacts === false) {
        doc.querySelectorAll('[data-sig-contact]').forEach((el) => el.remove());
    } else {
        doc.querySelectorAll('[data-sig-contact]').forEach((el) => {
            const key = el.getAttribute('data-sig-contact');
            const val = key === 'phone' ? (sig.phone || '').trim() : key === 'email' ? (sig.email || '').trim() : key === 'website' ? (sig.website || '').trim() : key === 'address' ? (sig.address || '').trim() : '';
            if (!val) { el.remove(); return; }
            if (key === 'website') {
                const a = el.querySelector('a');
                if (a) a.setAttribute('href', normalizeUrlStatic(val));
                const tv = el.querySelector('[data-val]');
                if (tv) tv.textContent = val;
            } else if (key === 'email') {
                const a = el.querySelector('a[data-sig-mail-link]');
                if (a) a.setAttribute('href', `mailto:${val}`);
                setContactText(el, val);
            } else {
                setContactText(el, val);
            }
        });
    }

    const socialContainers = [];
    doc.querySelectorAll('a.csoc').forEach((a) => {
        const container = a.parentElement;
        if (container && !socialContainers.includes(container)) socialContainers.push(container);
    });
    socialContainers.forEach((container) => {
        const existing = container.querySelector('a.csoc');
        const color = ov.socialColor || (existing && existing.style.color) || '#4f46e5';
        const vertical = (container.getAttribute('style') || '').toLowerCase().includes('column');
        if (ov.showSocial === false) { container.innerHTML = ''; return; }
        const chips = (sig.social_links || []).filter((s) => (s.url || '').trim()).map((s) => sigSocialChip(s.key, s.url, color, vertical ? 13 : 13, vertical ? 0 : 8));
        if (!chips.length) { container.innerHTML = ''; return; }
        container.innerHTML = vertical
            ? chips.map((c, i) => (i > 0 ? `<div style="width:1.5px;height:10px;background:#cbd5e1;border-radius:2px;margin:5px auto;"></div>${c}` : c)).join('')
            : chips.join('');
    });

    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => {
            const t = (n.nodeValue || '').trim();
            if (!t) return NodeFilter.FILTER_REJECT;
            const p = n.parentElement;
            if (!p || p.closest('a')) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
        }
    });
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);

    const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
    const websiteRE = /https?:\/\/[^\s<>"']+/gi;
    const phoneRE = /(?:[+\d][\d\s().\-]*?){9,}/g;

    textNodes.forEach((n) => {
        let v = n.nodeValue || '';
        v = v.replace(EMAIL_RE, (m) => (sig.email ? sig.email : m));
        if (sig.website) {
            v = v.replace(websiteRE, (url) => {
                const clean = url.replace(/[),.;]+$/, '');
                if (/@/.test(clean)) return url;
                if (SOCIAL_HOSTS.some((m) => m.re.test(clean))) return url;
                return normalizeUrlStatic(sig.website);
            });
        }
        if (sig.phone) {
            v = v.replace(phoneRE, (match) => {
                const digits = match.replace(/\D/g, '');
                return digits.length >= 9 && digits.length <= 15 ? sig.phone : match;
            });
        }
        n.nodeValue = v;
    });

    const candidates = textNodes
        .map((n, seq) => {
            const text = (n.nodeValue || '').replace(/\s+/g, ' ').trim();
            if (!text) return null;
            const el = n.parentElement;
            const st = (el && el.getAttribute && el.getAttribute('style')) || '';
            const size = parseInt((st.match(/font-size\s*:\s*(\d+(?:\.\d+)?)px?/i) || [])[1], 10) || 0;
            const weightStr = (st.match(/font-weight\s*:\s*(\d{3})|font-weight\s*:\s*(bold)/i) || [])[1] || (st.includes('font-weight:bold') ? '700' : '');
            const weight = weightStr ? (weightStr === 'bold' ? 700 : parseInt(weightStr, 10)) : (/font-siz/i.test(st) ? 400 : 0);
            const score = weight * 4 + size;
            return { n, text, score, seq };
        })
        .filter(Boolean)
        .sort((a, b) => b.score - a.score || a.seq - b.seq);

    const picks = [sig.full_name, sig.job_title, sig.company];
    const pickEls = [null, null, null];
    picks.forEach((val, i) => {
        if (!candidates[i]) return;
        const hide = (ov.showName === false && i === 0) || (ov.showTitle === false && i === 1) || (ov.showCompany === false && i === 2);
        if (!val || hide) {
            const parent = candidates[i].n.parentElement;
            const el = parent && parent.tagName === 'DIV' ? parent : (parent ? parent.closest('div') : null);
            if (el) el.remove();
            return;
        }
        candidates[i].n.nodeValue = val;
        pickEls[i] = candidates[i].n.parentElement;
    });

    if (ov.nameColor && pickEls[0]) pickEls[0].style.color = ov.nameColor;
    if (ov.titleColor && pickEls[1]) pickEls[1].style.color = ov.titleColor;
    const accentLineDivs = [];
    doc.querySelectorAll('div').forEach((d) => {
        const st = d.getAttribute('style') || '';
        const h = parseInt((st.match(/height\s*:\s*(\d+)px?/i) || [])[1], 10) || 0;
        const w = parseInt((st.match(/width\s*:\s*(\d+)px?/i) || [])[1], 10) || 0;
        if (h >= 2 && h <= 6 && w >= 30 && w <= 90 && /background:/.test(st)) accentLineDivs.push(d);
    });
    if (ov.showDivider === false) accentLineDivs.forEach((d) => d.remove());
    else {
        if (ov.dividerWidth) accentLineDivs.forEach((d) => d.style.height = `${ov.dividerWidth}px`);
        if (ov.accent) {
            accentLineDivs.forEach((d) => d.style.background = ov.accent);
            doc.querySelectorAll('a[href]').forEach((a) => {
                if (a.classList.contains('csoc') || /^mailto:/i.test(a.getAttribute('href') || '')) return;
                a.style.color = ov.accent;
            });
        }
    }
    if (ov.contactColor) {
        doc.querySelectorAll('[data-sig-contact]').forEach((el) => {
            if (el.getAttribute('data-sig-contact') === 'website') {
                const a = el.querySelector('a');
                if (a) a.style.color = ov.accent || ov.contactColor;
            } else {
                el.style.color = ov.contactColor;
            }
        });
    }
    if (ov.companyColor && pickEls[2]) pickEls[2].style.color = ov.companyColor;
    if (ov.titleFontSize && pickEls[1]) pickEls[1].style.fontSize = `${ov.titleFontSize}px`;
    if (ov.titleFontWeight && pickEls[1]) pickEls[1].style.fontWeight = ov.titleFontWeight;
    if (ov.companyFontSize && pickEls[2]) pickEls[2].style.fontSize = `${ov.companyFontSize}px`;
    if (ov.contactFontSize) doc.querySelectorAll('[data-sig-contact]').forEach((el) => el.style.fontSize = `${ov.contactFontSize}px`);
    if (ov.socialFontSize) doc.querySelectorAll('a.csoc').forEach((a) => a.style.fontSize = `${ov.socialFontSize}px`);
    if (pickEls[0]) {
        if (ov.nameFontSize) pickEls[0].style.fontSize = `${ov.nameFontSize}px`;
        if (ov.nameFontWeight) pickEls[0].style.fontWeight = ov.nameFontWeight;
        if (ov.nameUppercase) pickEls[0].style.textTransform = 'uppercase';
        if (ov.nameLetterSpacing) pickEls[0].style.letterSpacing = `${ov.nameLetterSpacing}px`;
    }
    if (ov.fontFamily) {
        doc.body.style.fontFamily = ov.fontFamily;
        doc.querySelectorAll('table').forEach((t) => {
            if (!/font-family\s*:/i.test(t.getAttribute('style') || '')) t.style.fontFamily = ov.fontFamily;
        });
    }
    if (ov.showLogo === false) doc.querySelectorAll('img[data-sig-logo]').forEach((img) => img.remove());
    if (ov.logoSize || ov.logoRadius) {
        doc.querySelectorAll('img[data-sig-logo]').forEach((img) => {
            if (ov.logoSize) { img.style.width = `${ov.logoSize}px`; img.style.height = `${ov.logoSize}px`; }
            if (ov.logoRadius) img.style.borderRadius = `${ov.logoRadius}px`;
        });
    }
    if (ov.logoLink === true && sig.website) {
        doc.querySelectorAll('img[data-sig-logo]').forEach((img) => {
            const a = img.closest('a');
            if (a) a.setAttribute('href', normalizeUrlStatic(sig.website));
            else {
                const link = doc.createElement('a');
                link.setAttribute('href', normalizeUrlStatic(sig.website));
                link.setAttribute('target', '_blank');
                link.setAttribute('rel', 'noreferrer');
                img.parentNode.insertBefore(link, img);
                link.appendChild(img);
            }
        });
    } else if (ov.logoLink === false) {
        doc.querySelectorAll('img[data-sig-logo]').forEach((img) => {
            const a = img.closest('a[href]');
            if (a && a.childElementCount === 1) a.parentNode.replaceChild(img, a);
        });
    }
    if (ov.logoPosition === 'right') {
        const logoImg = doc.querySelector('img[data-sig-logo]');
        const cell = logoImg ? logoImg.closest('td') : null;
        const row = cell ? cell.closest('tr') : null;
        if (row && cell) row.appendChild(cell);
    }
    if (ov.layout === 'vertical') {
        const logoImg = doc.querySelector('img[data-sig-logo]');
        const cell = logoImg ? logoImg.closest('td') : null;
        const row = cell ? cell.closest('tr') : null;
        if (row) {
            [...row.cells].forEach((td) => {
                td.style.display = 'block';
                td.style.width = 'auto';
                td.style.textAlign = 'center';
                td.style.paddingLeft = '0';
                td.style.paddingRight = '0';
            });
            row.querySelectorAll('[data-sig-contact]').forEach((el) => el.style.textAlign = 'center');
        }
    }
    if (ov.rowGap) {
        doc.querySelectorAll('[data-sig-contact]').forEach((el) => el.style.marginTop = `${ov.rowGap + 4}px`);
    }
    if (ov.bgColor) {
        doc.querySelectorAll('table, td').forEach((el) => {
            if (/background\s*:/.test(el.getAttribute('style') || '')) el.style.background = ov.bgColor;
        });
    }
    if (ov.cardRadius || ov.cardBorderWidth || ov.cardBorderColor) {
        const card = [...doc.querySelectorAll('table'), ...doc.querySelectorAll('td')].find((el) => /background\s*:/.test(el.getAttribute('style') || ''));
        if (card) {
            if (ov.cardRadius) card.style.borderRadius = `${ov.cardRadius}px`;
            if (ov.cardBorderWidth > 0) card.style.border = `${ov.cardBorderWidth}px solid ${ov.cardBorderColor || '#e2e8f0'}`;
        }
    }
    if (ov.textAlign) {
        doc.querySelectorAll('td').forEach((td) => {
            if (td.querySelector('img[data-sig-logo]')) return;
            td.style.textAlign = ov.textAlign;
        });
    }
    if (ov.padding && pickEls[0]) {
        const infoTd = pickEls[0].closest('td');
        if (infoTd) infoTd.style.padding = `${ov.padding}px 26px`;
    }

    const hoverColors = [];
    doc.querySelectorAll('a.csoc').forEach((a) => {
        const c = (a.style.color || '').trim();
        if (c) { a.setAttribute('data-h', c); if (!hoverColors.includes(c)) hoverColors.push(c); }
    });
    if (hoverColors.length) {
        const st = doc.createElement('style');
        st.textContent = `.csoc{transition:background .15s ease,color .15s ease,transform .15s ease}.csoc:hover{color:#fff!important;transform:translateY(-1px)}${hoverColors.map((c) => `.csoc[data-h='${c}']:hover{background:${c}!important}`).join('')}`;
        doc.body.insertBefore(st, doc.body.firstChild);
    }

    doc.querySelectorAll('[data-sig-contact]').forEach((el) => {
        const st = el.getAttribute('style') || '';
        if (/display\s*:\s*flex/i.test(st)) return;
        el.style.display = 'flex';
        el.style.alignItems = 'center';
        if (/text-align\s*:\s*center/i.test(st)) el.style.justifyContent = 'center';
        const a = el.querySelector('a');
        if (a && a.querySelector('svg')) {
            a.style.display = 'flex';
            a.style.alignItems = 'center';
            if (/text-align\s*:\s*center/i.test(st)) a.style.justifyContent = 'center';
        }
    });

    return {
        html: `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`,
        body: doc.body.innerHTML
    };
};

const defaultEditor = {
    fontFamily: 'Arial, Helvetica, sans-serif',
    textAlign: 'left',
    rowGap: 8,
    rowOrder: [...ROW_ORDER],
    nameFontSize: 18,
    nameFontWeight: 'bold',
    nameColor: '#0f172a',
    nameUppercase: false,
    nameLetterSpacing: 0.5,
    titleFontSize: 14,
    titleFontWeight: '600',
    titleColor: '',
    companyFontSize: 13,
    companyColor: '#64748b',
    contactFontSize: 13,
    contactColor: '#475569',
    contactGap: 5,
    socialFontSize: 12,
    socialColor: '',
    socialGap: 10,
    logoSize: 120,
    logoRadius: 0,
    showLogo: true,
    logoPosition: 'left',
    logoLink: false,
    logoOffsetX: 0,
    logoOffsetY: 0,
    dividerWidth: 2,
    dividerColor: '',
    padding: 20,
    showName: true,
    showTitle: true,
    showCompany: true,
    showContacts: true,
    showSocial: true,
    showDivider: true,
    bgColor: '#ffffff',
    borderRadius: 0,
    borderWidth: 0,
    borderColor: '#e2e8f0',
    layout: 'horizontal'
};

const BUILTIN_TEMPLATES = [
    {
        id: 'klasik',
        name: 'Klasik',
        desc: 'Zarif klasik kart, yuvarlak logo',
        bp: {
            fontFamily: 'Segoe UI, Arial, sans-serif',
            nameColor: '#0f172a', nameFontSize: 24, nameFontWeight: 'bold', nameUppercase: false, nameLetterSpacing: 0.4,
            titleColor: '#4f46e5', titleFontSize: 12, titleFontWeight: 'bold',
            companyColor: '#64748b', companyFontSize: 14,
            contactColor: '#475569', contactFontSize: 13.5,
            socialColor: '#4f46e5', socialFontSize: 13,
            dividerColor: '#4f46e5', dividerWidth: 4,
            bgColor: '#ffffff', borderRadius: 0, borderWidth: 0, borderColor: '#e0e7ff',
            logoSize: 175, logoRadius: 50, logoLink: false
        },
        html: `<table cellpadding="0" cellspacing="0" border="0" width="100%" style="font-family:Segoe UI,Arial,sans-serif;max-width:600px;margin:0 auto;color:#334155;padding:44px 30px;box-sizing:border-box;">
  <tr>
    <td style="padding:0;">
      <table cellpadding="0" cellspacing="0" border="0" width="100%">
        <tr>
          <td width="200" valign="middle" align="left" style="padding-right:32px;">
            <img src="${import.meta.env.BASE_URL}logo.svg" data-sig-logo alt="Logo" width="175" height="175" style="border-radius:50%;display:block;background:#ffffff;padding:9px;border:3px solid #e0e7ff;object-fit:contain;box-sizing:border-box;" />
          </td>
          <td valign="middle" style="padding:4px 26px;border-left:2px solid #e2e8f0;">
            <div style="font-size:24px;font-weight:800;color:#0f172a;letter-spacing:0.4px;">Ad Soyad</div>
            <div style="font-size:12px;font-weight:700;color:#4f46e5;text-transform:uppercase;letter-spacing:2px;margin-top:4px;">Unvan</div>
            <div style="height:4px;width:46px;background:#4f46e5;border-radius:2px;margin-top:8px;"></div>
            <div style="font-size:14px;color:#64748b;margin-top:10px;">Şirket Adı</div>
            <div data-sig-contact="phone" style="font-size:13.5px;color:#475569;margin-top:14px;">${phoneSvg(13)}<span data-val>+90 532 000 00 00</span></div>
            <div data-sig-contact="email" style="font-size:13.5px;color:#475569;margin-top:3px;"><a data-sig-mail-link href="mailto:ornek@firma.com" style="color:#475569;text-decoration:none;">${mailSvg(13)}<span data-val>ornek@firma.com</span></a></div>
            <div data-sig-contact="website" style="font-size:13.5px;margin-top:3px;"><a href="https://www.firma.com" style="color:#4f46e5;text-decoration:none;">${globeSvg(13)}<span data-val>www.firma.com</span></a></div>
            <div data-sig-contact="address" style="font-size:13.5px;color:#475569;margin-top:10px;">${locSvg(13)}<span data-val>İstanbul, Türkiye</span></div>
          </td>
          <td width="54" valign="middle" align="center" style="padding-left:14px;padding-right:70px;">
            ${tplSocialCol('#4f46e5')}
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`
    },
    {
        id: 'modern',
        name: 'Modern',
        desc: 'Degrade banner, şık tipografi',
        bp: {
            fontFamily: 'Segoe UI, Arial, sans-serif',
            nameColor: '#0f172a', nameFontSize: 24, nameFontWeight: 'bold', nameUppercase: false, nameLetterSpacing: 0.4,
            titleColor: '#4f46e5', titleFontSize: 12, titleFontWeight: 'bold',
            companyColor: '#64748b', companyFontSize: 14,
            contactColor: '#475569', contactFontSize: 13.5,
            socialColor: '#4f46e5', socialFontSize: 13,
            dividerColor: '#4f46e5', dividerWidth: 4,
            bgColor: '#f8faff', borderRadius: 18, borderWidth: 1, borderColor: '#e4e7f6',
            logoSize: 175, logoRadius: 26, logoLink: false
        },
        html: `<table cellpadding="0" cellspacing="0" border="0" width="100%" style="font-family:Segoe UI,Arial,sans-serif;max-width:600px;margin:0 auto;color:#334155;padding:44px 30px;box-sizing:border-box;">
  <tr>
    <td style="padding:0;">
      <table cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f8faff;border:1px solid #e4e7f6;border-radius:18px;padding:28px 0;">
        <tr>
          <td width="200" valign="middle" align="left" style="padding:26px 30px 26px 30px;">
            <img src="${import.meta.env.BASE_URL}logo.svg" data-sig-logo alt="Logo" width="175" height="175" style="border-radius:26px;display:block;background:#ffffff;padding:9px;border:3px solid #c7d2fe;object-fit:contain;box-sizing:border-box;" />
          </td>
          <td valign="middle" style="padding:4px 26px;border-left:2px solid #e4e7f6;">
            <div style="font-size:24px;font-weight:800;color:#0f172a;letter-spacing:0.4px;">Ad Soyad</div>
            <div style="font-size:12px;font-weight:700;color:#4f46e5;text-transform:uppercase;letter-spacing:2px;margin-top:4px;">Unvan</div>
            <div style="height:4px;width:46px;background:linear-gradient(90deg,#4f46e5,#a855f7);border-radius:2px;margin-top:8px;"></div>
            <div style="font-size:14px;color:#64748b;margin-top:10px;">Şirket Adı</div>
            <div data-sig-contact="phone" style="font-size:13.5px;color:#475569;margin-top:14px;">${phoneSvg(13)}<span data-val>+90 532 000 00 00</span></div>
            <div data-sig-contact="email" style="font-size:13.5px;color:#475569;margin-top:3px;"><a data-sig-mail-link href="mailto:ornek@firma.com" style="color:#475569;text-decoration:none;">${mailSvg(13)}<span data-val>ornek@firma.com</span></a></div>
            <div data-sig-contact="website" style="font-size:13.5px;margin-top:3px;"><a href="https://www.firma.com" style="color:#4f46e5;text-decoration:none;">${globeSvg(13)}<span data-val>www.firma.com</span></a></div>
            <div data-sig-contact="address" style="font-size:13.5px;color:#475569;margin-top:10px;">${locSvg(13)}<span data-val>İstanbul, Türkiye</span></div>
          </td>
          <td width="54" valign="middle" align="center" style="padding-left:14px;padding-right:70px;">
            ${tplSocialCol('#4f46e5')}
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`
    },
    {
        id: 'serit',
        name: 'Parlak',
        desc: 'Renkli kenar şeridi, kompakt',
        bp: {
            fontFamily: 'Segoe UI, Arial, sans-serif',
            nameColor: '#0f172a', nameFontSize: 24, nameFontWeight: 'bold', nameUppercase: false, nameLetterSpacing: 0,
            titleColor: '#0ea5e9', titleFontSize: 12, titleFontWeight: 'bold',
            companyColor: '#64748b', companyFontSize: 14,
            contactColor: '#475569', contactFontSize: 13.5,
            socialColor: '#0ea5e9', socialFontSize: 13,
            dividerColor: '#0ea5e9', dividerWidth: 2,
            bgColor: '#0ea5e9', borderRadius: 16, borderWidth: 1, borderColor: '#e5eaf0',
            logoSize: 185, logoRadius: 28, logoLink: false
        },
        html: `<table cellpadding="0" cellspacing="0" border="0" width="100%" style="font-family:Segoe UI,Arial,sans-serif;max-width:600px;margin:0 auto;padding:44px 30px;box-sizing:border-box;">
  <tr>
    <td style="padding:0;">
      <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border:1px solid #e5eaf0;border-radius:16px;overflow:hidden;">
        <tr>
          <td width="12" style="background:linear-gradient(180deg,#0ea5e9,#6366f1);"></td>
          <td style="padding:42px 26px;">
            <table cellpadding="0" cellspacing="0" border="0" width="100%">
              <tr>
                <td width="205" valign="middle" align="center">
                  <img src="${import.meta.env.BASE_URL}logo.svg" data-sig-logo alt="Logo" width="185" height="185" style="border-radius:28px;display:block;background:#ffffff;padding:7px;border:2px solid #dbeafe;object-fit:contain;box-sizing:border-box;" />
                </td>
                <td valign="middle" style="padding-left:24px;">
                  <div style="font-size:24px;font-weight:800;color:#0f172a;">Ad Soyad</div>
                  <div style="font-size:12px;font-weight:700;color:#0ea5e9;text-transform:uppercase;letter-spacing:1.8px;margin-top:3px;">Unvan</div>
                  <div style="height:2px;width:40px;background:#0ea5e9;border-radius:2px;margin-top:9px;"></div>
                  <div style="font-size:14px;color:#64748b;margin-top:9px;">Şirket Adı</div>
                  <div data-sig-contact="phone" style="font-size:13.5px;color:#475569;margin-top:13px;">${phoneSvg(12)}<span data-val>+90 532 000 00 00</span></div>
                  <div data-sig-contact="email" style="font-size:13.5px;color:#475569;margin-top:3px;"><a data-sig-mail-link href="mailto:ornek@firma.com" style="color:#475569;text-decoration:none;">${mailSvg(12)}<span data-val>ornek@firma.com</span></a></div>
                  <div data-sig-contact="website" style="font-size:13.5px;color:#475569;margin-top:3px;"><a href="https://www.firma.com" style="color:#0ea5e9;text-decoration:none;">${globeSvg(12)}<span data-val>www.firma.com</span></a></div>
                  <div data-sig-contact="address" style="font-size:13.5px;color:#475569;margin-top:11px;">${locSvg(12)}<span data-val>İstanbul, Türkiye</span></div>
                </td>
              </tr>
            </table>
            <div style="margin-top:16px;text-align:center;">${tplSocialRow('#0ea5e9')}</div>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`
    },
    {
        id: 'kart',
        name: 'Gece Kartı',
        desc: 'Koyu premium kart',
        bp: {
            fontFamily: 'Segoe UI, Arial, sans-serif',
            nameColor: '#f8fafc', nameFontSize: 24, nameFontWeight: 'bold', nameUppercase: false, nameLetterSpacing: 0.4,
            titleColor: '#38bdf8', titleFontSize: 12, titleFontWeight: 'bold',
            companyColor: '#94a3b8', companyFontSize: 14,
            contactColor: '#cbd5e1', contactFontSize: 13.5,
            socialColor: '#7dd3fc', socialFontSize: 13,
            dividerColor: '#38bdf8', dividerWidth: 4,
            bgColor: '#0f172a', borderRadius: 18, borderWidth: 1, borderColor: '#334155',
            logoSize: 175, logoRadius: 26, logoLink: false
        },
html: `<table cellpadding="0" cellspacing="0" border="0" width="100%" style="font-family:Segoe UI,Arial,sans-serif;max-width:600px;margin:0 auto;color:#cbd5e1;padding:44px 30px;box-sizing:border-box;">
  <tr>
    <td style="padding:0;">
      <table cellpadding="0" cellspacing="0" border="0" width="100%" style="background:linear-gradient(150deg,#0f172a,#1e293b);border:1px solid #334155;border-radius:18px;padding:28px 0;">
        <tr>
          <td width="200" valign="middle" align="left" style="padding:26px 30px 26px 30px;">
            <img src="${import.meta.env.BASE_URL}logo.svg" data-sig-logo alt="Logo" width="175" height="175" style="border-radius:26px;display:block;background:#ffffff;padding:8px;border:3px solid #7dd3fc;object-fit:contain;box-shadow:0 0 0 4px rgba(56,189,248,0.15);box-sizing:border-box;" />
          </td>
          <td valign="middle" style="padding:4px 26px;border-left:2px solid #334155;">
            <div style="font-size:24px;font-weight:800;color:#f8fafc;letter-spacing:0.4px;">Ad Soyad</div>
            <div style="font-size:12px;font-weight:700;color:#38bdf8;text-transform:uppercase;letter-spacing:2px;margin-top:4px;">Unvan</div>
            <div style="height:4px;width:46px;background:#38bdf8;border-radius:2px;margin-top:8px;"></div>
            <div style="font-size:14px;color:#94a3b8;margin-top:10px;">Şirket Adı</div>
            <div data-sig-contact="phone" style="font-size:13.5px;color:#cbd5e1;margin-top:14px;">${phoneSvg(13)}<span data-val>+90 532 000 00 00</span></div>
            <div data-sig-contact="email" style="font-size:13.5px;color:#cbd5e1;margin-top:3px;"><a data-sig-mail-link href="mailto:ornek@firma.com" style="color:#e2e8f0;text-decoration:none;">${mailSvg(13)}<span data-val>ornek@firma.com</span></a></div>
            <div data-sig-contact="website" style="font-size:13.5px;color:#cbd5e1;margin-top:3px;"><a href="https://www.firma.com" style="color:#38bdf8;text-decoration:none;">${globeSvg(13)}<span data-val>www.firma.com</span></a></div>
            <div data-sig-contact="address" style="font-size:13.5px;color:#94a3b8;margin-top:10px;">${locSvg(13)}<span data-val>İstanbul, Türkiye</span></div>
          </td>
          <td width="54" valign="middle" align="center" style="padding-left:14px;padding-right:70px;">
            ${tplSocialCol('#7dd3fc')}
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`
    }
];

const EDITOR_MENUS = [
    { key: 'genel', label: 'Genel', icon: Settings2 },
    { key: 'kart', label: 'Kart', icon: Tag },
    { key: 'sira', label: 'Satırlar', icon: ChevronUp },
    { key: 'ayrac', label: 'Ayraç', icon: PenTool },
    { key: 'isim', label: 'İsim', icon: User },
    { key: 'unvan', label: 'Unvan', icon: Briefcase },
    { key: 'sirket', label: 'Şirket', icon: Building2 },
    { key: 'iletisim', label: 'İletişim', icon: Phone },
    { key: 'sosyal', label: 'Sosyal', icon: Share2 }
];

const SigTemplateThumb = ({ t, sig, siteLogo }) => {
    const filled = useMemo(() => fillTemplateHtml(t.html, sig, siteLogo), [t, sig, siteLogo]);
    const canvasRef = useRef(null);
    const viewportRef = useRef(null);

    useLayoutEffect(() => {
        const apply = () => {
            const vp = viewportRef.current;
            const el = canvasRef.current;
            if (!vp || !el) return;
            const vw = vp.clientWidth;
            const vh = vp.clientHeight;
            const cw = el.offsetWidth || 500;
            const ch = el.offsetHeight || 120;
            if (!vw || !cw || !vh) return;
            const pad = 16;
            const scaleW = (vw - pad) / cw;
            const scaleH = (vh - pad) / ch;
            const s = Math.min(1.6, Math.max(scaleW, scaleH, 0.4));
            el.style.transform = `scale(${s})`;
            el.style.transformOrigin = 'top left';
            el.style.marginLeft = `${(vw - cw * s) / 2}px`;
            el.style.marginTop = `${(vh - ch * s) / 2}px`;
        };
        apply();
        window.addEventListener('load', apply);
        window.addEventListener('resize', apply);
        return () => {
            window.removeEventListener('load', apply);
            window.removeEventListener('resize', apply);
        };
    }, [filled]);

    return (
        <div className="sig-thumb-viewport" ref={viewportRef}>
            <div className="sig-thumb-canvas" ref={canvasRef}>
                <div dangerouslySetInnerHTML={{ __html: filled.body }} />
            </div>
        </div>
    );
};

const buildSignatureHTML = (sig, color, logoUrl, editor) => {
    const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const normalizeUrl = (url) => {
        const s = String(url || '').trim();
        if (!s) return '';
        if (/^https?:\/\//i.test(s)) return s;
        return 'https://' + s;
    };
    const e = { ...defaultEditor, ...editor };
    const divColor = e.dividerColor || color;
    const socColor = e.socialColor || color;
    const titleColor = e.titleColor || color;
    const align = e.textAlign === 'center' ? 'center' : e.textAlign === 'right' ? 'right' : 'left';
    const alignStyle = e.textAlign === 'center' ? 'text-align:center;' : e.textAlign === 'right' ? 'text-align:right;' : '';

    const socialParts = e.showSocial ? (sig.social_links || []).filter((s) => s.url).map((s) => sigSocialChip(s.key, s.url, socColor, e.socialFontSize, e.socialGap)).join(' ') : '';
    const sigDocStyle = () => `<style>.csoc{transition:background .15s ease,color .15s ease,transform .15s ease}.csoc:hover{background:${socColor}!important;color:#fff!important;transform:translateY(-1px)}</style>`;

    const contactRows = [];
    if (e.showContacts) {
        if (sig.phone) contactRows.push(`<tr><td style="padding:${e.contactGap}px 0;font-size:${e.contactFontSize}px;color:${e.contactColor};">${esc(sig.phone)}</td></tr>`);
        if (sig.email) contactRows.push(`<tr><td style="padding:${e.contactGap}px 0;font-size:${e.contactFontSize}px;color:${e.contactColor};"><a href="mailto:${esc(sig.email)}" style="color:${e.contactColor};text-decoration:none;">${esc(sig.email)}</a></td></tr>`);
        if (sig.website) contactRows.push(`<tr><td style="padding:${e.contactGap}px 0;font-size:${e.contactFontSize}px;color:${e.contactColor};"><a href="${normalizeUrl(sig.website)}" target="_blank" style="color:${e.contactColor};text-decoration:none;">${globeSvg(Math.round(e.contactFontSize))}${esc(sig.website)}</a></td></tr>`);
        if (sig.address) contactRows.push(`<tr><td style="padding:${e.contactGap}px 0;font-size:${e.contactFontSize}px;color:${e.contactColor};">${esc(sig.address)}</td></tr>`);
    }

    const rowHTML = {};
    const nameExtra = `text-transform:${e.nameUppercase ? 'uppercase' : 'none'};letter-spacing:${e.nameLetterSpacing}px;`;
    if (e.showName && sig.full_name) rowHTML.name = `<tr><td style="font-size:${e.nameFontSize}px;font-weight:${e.nameFontWeight};color:${e.nameColor};${nameExtra}padding:${e.rowGap}px 0;">${esc(sig.full_name)}</td></tr>`;
    else if (e.showName) rowHTML.name = `<tr><td style="font-size:${e.nameFontSize}px;font-weight:${e.nameFontWeight};color:${e.nameColor};${nameExtra}padding:${e.rowGap}px 0;">Ad Soyad</td></tr>`;
    if (e.showTitle && sig.job_title) rowHTML.title = `<tr><td style="font-size:${e.titleFontSize}px;font-weight:${e.titleFontWeight};color:${titleColor};padding:${e.rowGap}px 0;">${esc(sig.job_title)}</td></tr>`;
    if (e.showCompany && sig.company) rowHTML.company = `<tr><td style="font-size:${e.companyFontSize}px;color:${e.companyColor};padding:${e.rowGap}px 0;">${esc(sig.company)}</td></tr>`;
    if (sig.slogan) rowHTML.slogan = `<tr><td style="font-size:${e.companyFontSize}px;color:${e.companyColor};padding:${e.rowGap}px 0;font-style:italic;">${esc(sig.slogan)}</td></tr>`;
    if (contactRows.length) rowHTML.contacts = `<tr><td style="padding-top:6px;"><table cellpadding="0" cellspacing="0" border="0">${contactRows.join('')}</table></td></tr>`;
    if (socialParts) rowHTML.social = `<tr><td style="padding-top:6px;">${socialParts}</td></tr>`;

    const infoRows = (e.rowOrder || ROW_ORDER).map((k) => rowHTML[k]).filter(Boolean);

    const contentPad = `${Math.max(6, Math.round(e.padding))}px`;
    const logoRadiusStyle = e.logoRadius ? `border-radius:${e.logoRadius}px;` : '';
    const cardStyle = `font-family:${e.fontFamily};background:${e.bgColor};border-radius:${e.borderRadius}px;${e.borderWidth ? `border:${e.borderWidth}px solid ${e.borderColor};` : ''}`;

    const showLogo = e.showLogo !== false && Boolean(logoUrl);
    const offX = e.logoOffsetX || 0;
    const offY = e.logoOffsetY || 0;
    const offsetStyle = [offX ? `margin-${e.logoPosition === 'right' ? 'right' : 'left'}:${offX}px;` : '', offY ? `margin-top:${offY}px;` : ''].join(' ');
    const makeLogo = (display) => {
        if (!showLogo) return '';
        const img = `<img src="${logoUrl}" alt="Logo" style="display:${display};max-height:${e.logoSize}px;max-width:${e.logoSize * 2}px;${logoRadiusStyle}${offsetStyle}" />`;
        return e.logoLink && sig.website ? `<a href="${normalizeUrl(sig.website)}" target="_blank" style="text-decoration:none;">${img}</a>` : img;
    };

    if (e.layout === 'vertical') {
        return `<!DOCTYPE html>
<html><head><meta charset="utf-8">${sigDocStyle()}</head><body>
<table cellpadding="0" cellspacing="0" border="0" style="${cardStyle}">
  <tr><td style="text-align:center;padding-bottom:12px;">${makeLogo('inline-block')}</td></tr>
  ${showLogo ? `<tr><td style="padding-bottom:12px;"><div style="width:100%;height:${e.dividerWidth}px;background:${divColor};"></div></td></tr>` : ''}
  <tr><td ${alignStyle}><table cellpadding="0" cellspacing="0" border="0" style="${alignStyle}display:inline-block;">${infoRows.join('')}</table></td></tr>
</table></body></html>`;
    }

    const logoCell = `<td style="vertical-align:top;">${makeLogo('block')}</td>`;
    const infoCell = `<td style="vertical-align:top;${alignStyle}"><table cellpadding="0" cellspacing="0" border="0" style="${alignStyle}display:inline-block;">${infoRows.join('')}</table></td>`;
    const dividerTD = e.showDivider ? `<td style="border-left:${e.dividerWidth}px solid ${divColor};padding:0 ${contentPad};vertical-align:top;"></td>` : '';
    const effDividerTD = showLogo ? dividerTD : '';

    return `<!DOCTYPE html>
<html><head><meta charset="utf-8">${sigDocStyle()}</head><body>
<table cellpadding="0" cellspacing="0" border="0" style="${cardStyle}">
  <tr>
    ${showLogo && e.logoPosition === 'right' ? `${infoCell}${effDividerTD}${logoCell}` : `${logoCell}${effDividerTD}${infoCell}`}
  </tr>
</table></body></html>`;
};

const Toggle = ({ value, onChange }) => (
    <button type="button" className="sig-toggle-btn" onClick={() => onChange(!value)}>
        {value ? <ToggleRight size={18} className="sig-toggle-on" /> : <ToggleLeft size={18} />}
    </button>
);

const RangeInput = ({ label, value, min, max, onChange, step = 1, suffix = 'px' }) => {
    const inputRef = useRef(null);
    const draggingRef = useRef(false);

    const valueFromX = useCallback((clientX) => {
        const el = inputRef.current;
        if (!el) return Number(value);
        const rect = el.getBoundingClientRect();
        if (!rect.width) return Number(value);
        const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
        const raw = min + ratio * (max - min);
        const stepped = Math.round(raw / step) * step;
        return Math.min(max, Math.max(min, Number(stepped.toFixed(6))));
    }, [min, max, step, value]);

    const handlePointerDown = (e) => {
        e.preventDefault();
        draggingRef.current = true;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        onChange(valueFromX(e.clientX));
    };
    const handlePointerMove = (e) => {
        if (!draggingRef.current) return;
        onChange(valueFromX(e.clientX));
    };
    const handlePointerUp = (e) => {
        draggingRef.current = false;
        try { e.currentTarget.releasePointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    };

    return (
        <div className="sig-editor-row">
            <label className="sig-editor-label">{label}</label>
            <div className="sig-editor-range" onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerCancel={handlePointerUp}>
                <input type="range" min={min} max={max} step={step} value={value} ref={inputRef} onChange={(e) => onChange(Number(e.target.value))} aria-label={label} />
                <span className="sig-editor-val">{value}{suffix}</span>
            </div>
        </div>
    );
};

const ColorInput = ({ label, value, onChange, placeholder }) => (
    <div className="sig-editor-row">
        <label className="sig-editor-label">{label}</label>
        <div className="sig-editor-color">
            <input type="color" value={value || '#6366f1'} onChange={(e) => onChange(e.target.value)} />
            <input type="text" value={value} placeholder={placeholder || 'Site rengi'} onChange={(e) => onChange(e.target.value)} />
            {value && <button type="button" className="sig-editor-clear" onClick={() => onChange('')}>×</button>}
        </div>
    </div>
);

const roundRectPath = (ctx, x, y, w, h, r) => {
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.arcTo(x + w, y, x + w, y + rr, rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
    ctx.lineTo(x + rr, y + h);
    ctx.arcTo(x, y + h, x, y + h - rr, rr);
    ctx.lineTo(x, y + rr);
    ctx.arcTo(x, y, x + rr, y, rr);
    ctx.closePath();
};

const renderLogoToCanvas = (img) => {
    if (!img || !img.complete) return null;
    const cs = window.getComputedStyle(img);
    const w = parseFloat(cs.width) || 0;
    const h = parseFloat(cs.height) || 0;
    if (!w || !h) return null;
    const borderW = parseFloat(cs.borderTopWidth) || 0;
    const padW = parseFloat(cs.paddingLeft) || 0;
    const bg = cs.backgroundColor;
    const borderColor = cs.borderTopColor;
    const radTxt = (cs.borderRadius || '0').trim();
    let radius = 0;
    if (radTxt.endsWith('%')) radius = Math.min(w, h) * (parseFloat(radTxt) / 100);
    else radius = parseFloat(radTxt) || 0;
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') {
        ctx.save();
        roundRectPath(ctx, 0, 0, w, h, radius);
        ctx.clip();
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
    }
    if (borderW > 0 && borderColor && borderColor !== 'rgba(0, 0, 0, 0)') {
        ctx.save();
        roundRectPath(ctx, borderW / 2, borderW / 2, w - borderW, h - borderW, Math.max(0, radius - borderW));
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = borderW;
        ctx.stroke();
        ctx.restore();
    }
    const availW = w - 2 * borderW - 2 * padW;
    const availH = h - 2 * borderW - 2 * padW;
    if (availW > 0 && availH > 0) {
        const nw = img.naturalWidth;
        const nh = img.naturalHeight;
        let dw = availW;
        let dh = availH;
        if (nw > 0 && nh > 0) {
            const boxA = availW / availH;
            const imgA = nw / nh;
            if (imgA > boxA) { dw = availW; dh = availW / imgA; }
            else { dh = availH; dw = availH * imgA; }
        }
        const dx = borderW + padW + (availW - dw) / 2;
        const dy = borderW + padW + (availH - dh) / 2;
        ctx.save();
        roundRectPath(ctx, 0, 0, w, h, radius);
        ctx.clip();
        try { ctx.drawImage(img, dx, dy, dw, dh); } catch (e) { /* ignore */ }
        ctx.restore();
    }
    return canvas;
};

const MailSignaturePage = () => {
    const [sig, setSig] = useState(defaultSignature);
    const [siteColor, setSiteColor] = useState(DEFAULT_THEME.primary);
    const [siteLogo, setSiteLogo] = useState(SITE_LOGO_FALLBACK);
    const [adminLogos, setAdminLogos] = useState({ logo_light: SITE_LOGO_FALLBACK, logo_dark: SITE_LOGO_FALLBACK });
    const [saving, setSaving] = useState(false);
    const [socialFormPlatform, setSocialFormPlatform] = useState('instagram');
    const [socialFormValue, setSocialFormValue] = useState('');
    const [socialSelectorOpen, setSocialSelectorOpen] = useState(false);
    const [activeSection, setActiveSection] = useState('');
    const [menuLeft, setMenuLeft] = useState(0);
    const [menuUp, setMenuUp] = useState(false);
    const [menuMaxH, setMenuMaxH] = useState(430);
    const [previewBackdrop, setPreviewBackdrop] = useState('kart');
    const [previewLogo, setPreviewLogo] = useState('logo_light');
    const menuBarRef = useRef(null);

    const openMenu = (key, evt) => {
        if (activeSection === key) { setActiveSection(''); return; }
        setActiveSection(key);
        const btn = evt.currentTarget;
        const bar = menuBarRef.current;
        if (btn && bar) {
            const popW = 320;
            setMenuLeft(Math.min(Math.max(btn.offsetLeft, 4), Math.max(bar.clientWidth - popW - 4, 4)));
            const r = bar.getBoundingClientRect();
            const spaceAbove = r.top;
            const spaceBelow = window.innerHeight - r.top;
            const up = spaceAbove > spaceBelow;
            setMenuUp(up);
            setMenuMaxH(Math.max(120, Math.min(430, (up ? spaceAbove : spaceBelow) - 16)));
        }
    };
    const [editor, setEditor] = useState({ ...defaultEditor });
    const [templates, setTemplates] = useState([]);
    const [activeTemplateId, setActiveTemplateId] = useState(null);
    const [templatesOpen, setTemplatesOpen] = useState(false);
    const [logoDragging, setLogoDragging] = useState(false);
    const logoDragRef = useRef(null);
    const logoResizeRef = useRef(null);
    const lastSavedRef = useRef('');

    const handleLogoDragMove = (e) => {
        const d = logoDragRef.current;
        if (!d) return;
        const dx = d.offX + (e.clientX - d.sx);
        const dy = d.offY + (e.clientY - d.sy);
        setEditor((prev) => ({
            ...prev,
            logoOffsetX: Math.max(-30, Math.min(30, Math.round(dx))),
            logoOffsetY: Math.max(-40, Math.min(40, Math.round(dy))),
            logoPosition: e.clientX < d.center ? 'left' : 'right'
        }));
    };

    const handleLogoDragEnd = () => {
        logoDragRef.current = null;
        setLogoDragging(false);
        window.removeEventListener('pointermove', handleLogoDragMove);
        window.removeEventListener('pointerup', handleLogoDragEnd);
    };

    const startLogoDrag = (e) => {
        if (editor.showLogo === false) return;
        const card = previewRef.current;
        if (!card) return;
        e.preventDefault();
        e.stopPropagation();
        const rect = card.getBoundingClientRect();
        logoDragRef.current = {
            sx: e.clientX,
            sy: e.clientY,
            offX: editor.logoOffsetX || 0,
            offY: editor.logoOffsetY || 0,
            center: rect.left + rect.width / 2
        };
        setLogoDragging(true);
        window.addEventListener('pointermove', handleLogoDragMove);
        window.addEventListener('pointerup', handleLogoDragEnd);
    };

    const resetLogoDrag = () => {
        setEditor((prev) => ({ ...prev, logoOffsetX: 0, logoOffsetY: 0 }));
        toast.success('Logo konumu sıfırlandı.');
    };

    const startLogoResize = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!e.target || !e.target.closest) return;
        if (e.target.closest) {
            const img = e.target.closest('img[data-sig-logo], .sig-preview-logo');
            if (!img) return;
        }
        logoResizeRef.current = { sx: e.clientX, sy: e.clientY, size: editor.logoSize || 120 };
        const move = (ev) => {
            const r = logoResizeRef.current;
            if (!r) return;
            const dx = (ev.clientX - r.sx) * 1.5;
            const dy = (ev.clientY - r.sy) * 1.5;
            const use = Math.abs(dx) > Math.abs(dy) ? dx : dy;
            const size = Math.max(40, Math.min(300, Math.round(r.size + use)));
            updateEditor('logoSize', size);
        };
        const up = () => {
            logoResizeRef.current = null;
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
    };

    const dirty = lastSavedRef.current !== '' && JSON.stringify({ sig, editor }) !== lastSavedRef.current;

    const previewRef = useRef(null);
    const templateRef = useRef(null);

    useEffect(() => {
        const token = localStorage.getItem('authToken');
        api.get('/admin/settings', { headers: { Authorization: `Bearer ${token}` } })
            .then((res) => {
                const siteSettings = res.data.data?.siteSettings || [];
                const map = {};
                siteSettings.forEach((s) => { map[s.key_name] = s.key_value; });
                if (map.theme_primary_color && normalizeHexColor(map.theme_primary_color)) setSiteColor(normalizeHexColor(map.theme_primary_color));
                if (map.logo_light) {
                    setSiteLogo(map.logo_light);
                    setAdminLogos((prev) => ({ ...prev, logo_light: map.logo_light }));
                }
                if (map.logo_dark) setAdminLogos((prev) => ({ ...prev, logo_dark: map.logo_dark }));
                const found = map.mail_signature;
                if (found) {
                    try {
                        const parsed = JSON.parse(found);
                        const nextSig = { ...defaultSignature };
                        for (const k of Object.keys(defaultSignature)) {
                            if (parsed[k] !== undefined) nextSig[k] = parsed[k];
                        }
                        const nextEditor = { ...defaultEditor, ...(parsed.editor || {}) };
                        nextEditor.rowGap = Math.max(Number(nextEditor.rowGap) || 0, 8);
                        nextEditor.contactGap = Math.max(Number(nextEditor.contactGap) || 0, 5);
                        nextEditor.logoLink = false;
                        setSig(nextSig);
                        setEditor(nextEditor);
                        lastSavedRef.current = JSON.stringify({ sig: nextSig, editor: nextEditor });
                    } catch (e) { console.warn('Failed to parse mail_signature:', e); }
                }
            })
            .catch((err) => console.error('Failed to load settings:', err));
    }, []);

    useEffect(() => {
        if (!socialSelectorOpen) return undefined;
        const handleClick = (e) => { if (!e.target.closest('.platform-picker-wrap')) setSocialSelectorOpen(false); };
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, [socialSelectorOpen]);

    useEffect(() => {
        if (!activeSection) return undefined;
        const handleDown = (e) => {
            if (menuBarRef.current && !menuBarRef.current.contains(e.target)) setActiveSection('');
        };
        document.addEventListener('mousedown', handleDown);
        return () => document.removeEventListener('mousedown', handleDown);
    }, [activeSection]);

    useEffect(() => {
        try {
            const raw = localStorage.getItem(TEMPLATE_STORE_KEY);
            const stored = raw ? JSON.parse(raw) : [];
            const synced = stored.filter((t) => t && t.id && !(t.id.startsWith('builtin-') || BUILTIN_TEMPLATES.some((b) => b.id === t.id)));
            setTemplates(synced);
        } catch (e) { console.warn('Failed to read templates:', e); }
    }, []);

    useEffect(() => {
        try { localStorage.setItem(TEMPLATE_STORE_KEY, JSON.stringify(templates)); } catch (e) { /* ignore */ }
    }, [templates]);

    const updateField = (field, value) => setSig((prev) => ({ ...prev, [field]: value }));
    const updateEditor = (key, value) => setEditor((prev) => ({ ...prev, [key]: value }));
    const updateSocialLink = (index, url) => setSig((prev) => { const u = [...prev.social_links]; u[index] = { ...u[index], url }; return { ...prev, social_links: u }; });
    const removeSocialLink = (index) => setSig((prev) => ({ ...prev, social_links: prev.social_links.filter((_, i) => i !== index) }));

    const moveRow = (key, dir) => {
        setEditor((prev) => {
            const arr = [...prev.rowOrder];
            const i = arr.indexOf(key);
            const j = i + dir;
            if (i === -1 || j < 0 || j >= arr.length) return prev;
            [arr[i], arr[j]] = [arr[j], arr[i]];
            return { ...prev, rowOrder: arr };
        });
    };

    const renderInfoRow = (key) => {
        switch (key) {
            case 'name':
                if (!editor.showName || !(sig.full_name || '').trim()) return null;
                return (
                    <div key="name" className="sig-preview-name" style={{ fontSize: editor.nameFontSize, fontWeight: editor.nameFontWeight, color: effNameColor, textTransform: editor.nameUppercase ? 'uppercase' : 'none', letterSpacing: editor.nameLetterSpacing }}>
                        {sig.full_name}
                    </div>
                );
            case 'title':
                if (!editor.showTitle || !(sig.job_title || '').trim()) return null;
                return (
                    <div key="title" className="sig-preview-title" style={{ fontSize: editor.titleFontSize, fontWeight: editor.titleFontWeight, color: effTitleColor }}>
                        {sig.job_title}
                    </div>
                );
            case 'company':
                if (!editor.showCompany || !(sig.company || '').trim()) return null;
                return (
                    <div key="company" className="sig-preview-company" style={{ fontSize: editor.companyFontSize, color: effCompanyColor }}>
                        {sig.company}
                    </div>
                );
            case 'slogan':
                return (sig.slogan || '').trim() && (
                    <div key="slogan" className="sig-preview-company" style={{ fontSize: editor.companyFontSize, color: effCompanyColor, fontStyle: 'italic' }}>
                        {sig.slogan}
                    </div>
                );
            case 'contacts': {
                if (!editor.showContacts) return null;
                const items = [];
                if ((sig.phone || '').trim()) items.push(<div key="p">{sig.phone}</div>);
                if ((sig.email || '').trim()) items.push(<div key="e"><a href={`mailto:${sig.email}`} style={{ color: effContactColor }}>{sig.email}</a></div>);
                if ((sig.website || '').trim()) items.push(
                    <div key="w" className="sig-contact-icon-row"><Globe size={editor.contactFontSize} /><a href={normalizeUrl(sig.website)} target="_blank" rel="noreferrer" style={{ color: effContactColor }}>{sig.website}</a></div>
                );
                if ((sig.address || '').trim()) items.push(<div key="a">{sig.address}</div>);
                if (!items.length) return null;
                return (
                    <div key="contacts" className="sig-preview-contacts" style={{ fontSize: editor.contactFontSize, color: effContactColor, gap: editor.contactGap }}>
                        {items}
                    </div>
                );
            }
            case 'social': {
                if (!editor.showSocial) return null;
                const filled = sig.social_links.filter((s) => (s.url || '').trim());
                if (!filled.length) return null;
                return (
                    <div key="social" className="sig-preview-social" style={{ gap: editor.socialGap, justifyContent: editor.textAlign === 'center' ? 'center' : editor.textAlign === 'right' ? 'flex-end' : 'flex-start' }}>
                        {filled.map((s) => {
                            const preset = SOCIAL_PRESETS.find((p) => p.key === s.key);
                            const label = preset ? preset.label : s.key;
                            const chipSize = Math.max(22, Math.round(editor.socialFontSize) + 14);
                            return preset?.icon ? (
                                <a key={s.key} href={normalizeUrl(s.url)} target="_blank" rel="noreferrer" title={label} className="sig-preview-soc" style={{ '--sc': socColor, width: chipSize, height: chipSize }}>
                                    <preset.icon size={Math.max(10, Math.round(chipSize * 0.5))} />
                                </a>
                            ) : (
                                <a key={s.key} href={normalizeUrl(s.url)} target="_blank" rel="noreferrer" className="sig-preview-soc" style={{ '--sc': socColor, padding: '0 10px', fontSize: editor.socialFontSize }}>{label}</a>
                            );
                        })}
                    </div>
                );
            }
            default:
                return null;
        }
    };

    const resetAll = () => {
        setSig({ ...defaultSignature });
        setEditor({ ...defaultEditor, ...(template && template.bp ? template.bp : {}) });
        lastSavedRef.current = JSON.stringify({ sig: defaultSignature, editor: defaultEditor });
        toast.info('Tüm ayarlar sıfırlandı.');
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            const token = localStorage.getItem('authToken');
            const payload = { ...sig, editor };
            await api.put('/admin/settings', { settings: [{ key_name: 'mail_signature', key_value: JSON.stringify(payload), group_name: 'user' }] }, { headers: { Authorization: `Bearer ${token}` } });
            lastSavedRef.current = JSON.stringify({ sig, editor });
            toast.success('Mail imzası kaydedildi.');
        } catch (error) { toast.error('Kaydetme sırasında hata oluştu.'); } finally { setSaving(false); }
    };

    useEffect(() => {
        const onKey = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                e.preventDefault();
                handleSave();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [sig, editor, saving]);

    const template = (() => {
        if (activeTemplateId && (activeTemplateId.startsWith('builtin-') || BUILTIN_TEMPLATES.some((b) => b.id === activeTemplateId))) {
            const bt = BUILTIN_TEMPLATES.find((b) => `builtin-${b.id}` === activeTemplateId || b.id === activeTemplateId);
            if (bt) return { id: activeTemplateId, name: bt.name, html: bt.html, bp: bt.bp };
        }
        return Array.isArray(templates) ? templates.find((t) => t.id === activeTemplateId) || null : null;
    })();
    const templateOverlay = useMemo(() => {
        if (!template) return {};
        const bk = (key) => (template.bp && template.bp[key] != null ? template.bp[key] : defaultEditor[key]);
        const diff = (key) => {
            const v = editor[key];
            return v !== undefined && v !== null && v !== '' && v !== bk(key) ? v : undefined;
        };
        return {
            nameColor: diff('nameColor'),
            titleColor: diff('titleColor'),
            accent: diff('dividerColor'),
            contactColor: diff('contactColor'),
            socialColor: diff('socialColor'),
            companyColor: diff('companyColor'),
            fontFamily: diff('fontFamily'),
            nameFontSize: diff('nameFontSize'),
            nameFontWeight: diff('nameFontWeight'),
            nameUppercase: diff('nameUppercase'),
            nameLetterSpacing: diff('nameLetterSpacing'),
            titleFontSize: diff('titleFontSize'),
            titleFontWeight: diff('titleFontWeight'),
            companyFontSize: diff('companyFontSize'),
            contactFontSize: diff('contactFontSize'),
            socialFontSize: diff('socialFontSize'),
            dividerWidth: diff('dividerWidth'),
            bgColor: diff('bgColor'),
            cardRadius: diff('borderRadius'),
            cardBorderWidth: diff('borderWidth'),
            cardBorderColor: diff('borderColor'),
            logoSize: diff('logoSize'),
            logoRadius: diff('logoRadius'),
            textAlign: editor.textAlign && editor.textAlign !== 'left' ? editor.textAlign : undefined,
            padding: editor.padding && editor.padding !== 20 ? editor.padding : undefined,
            logoLink: typeof editor.logoLink === 'boolean' ? editor.logoLink : undefined,
            layout: diff('layout'),
            logoPosition: diff('logoPosition'),
            rowGap: diff('rowGap'),
            showName: editor.showName !== false,
            showTitle: editor.showTitle !== false,
            showCompany: editor.showCompany !== false,
            showContacts: editor.showContacts !== false,
            showSocial: editor.showSocial !== false,
            showLogo: editor.showLogo !== false,
            showDivider: editor.showDivider !== false
        };
    }, [template, editor]);
    const filledTemplate = useMemo(() => (template ? fillTemplateHtml(template.html, sig, siteLogo, templateOverlay) : null), [template, sig, siteLogo, templateOverlay]);
    const templateHtml = filledTemplate ? filledTemplate.html : '';
    const templateBody = filledTemplate ? filledTemplate.body : '';

    const seededTemplateRef = useRef(null);
    const tid = template ? template.id : null;
    useEffect(() => {
        if (!template) { seededTemplateRef.current = null; return; }
        if (template.bp && seededTemplateRef.current !== tid) {
            seededTemplateRef.current = tid;
            setEditor((prev) => ({ ...prev, ...template.bp }));
        }
    }, [tid]);

    const [tplFit, setTplFit] = useState({ r: 1, w: 0, h: 0, nw: 0 });
    useEffect(() => {
        const wrap = templateRef.current;
        const inner = wrap && wrap.firstElementChild;
        if (!wrap || !template || !inner) { setTplFit({ r: 1, w: 0, h: 0, nw: 0 }); return; }
        const area = wrap.parentElement;
        const measure = () => {
            wrap.style.width = '';
            wrap.style.height = '';
            wrap.style.transform = '';
            inner.style.width = '';
            void inner.offsetWidth;
            const nw = Math.max(200, inner.scrollWidth);
            const nh = Math.max(120, inner.scrollHeight);
            inner.style.width = `${nw}px`;
            const innerW = Math.max(80, area.clientWidth - 72);
            const innerH = Math.max(80, area.clientHeight - 72);
            const r = Math.min(innerW / nw, innerH / nh, 1.7);
            const w = Math.round(nw * r);
            const h = Math.round(nh * r);
            const active = r < 1 || r > 1.01;
            const next = active ? { r, w, h, nw } : { r: 1, w: 0, h: 0, nw };
            setTplFit((prev) => (prev.r === next.r && prev.w === next.w && prev.h === next.h && prev.nw === next.nw ? prev : next));
        };
        measure();
        const ro = new ResizeObserver(() => measure());
        ro.observe(area); ro.observe(wrap);
        window.addEventListener('resize', measure);
        return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
    }, [template, templateBody]);

    useEffect(() => {
        const wrap = templateRef.current;
        if (!wrap || !template) return;
        const logo = wrap.querySelector('img[data-sig-logo]');
        if (!logo) return;
        logo.style.cursor = 'nwse-resize';
        logo.addEventListener('pointerdown', startLogoResize);
        return () => logo.removeEventListener('pointerdown', startLogoResize);
    }, [templateBody]);

    const onTemplateFile = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (!/\.(html?|txt)$/i.test(file.name)) {
            toast.error('İmza şablonu .html uzantılı bir dosya olmalıdır.');
            e.target.value = '';
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            const html = String(reader.result || '');
            if (!html.trim()) { toast.error('Geçersiz dosya seçildi.'); return; }
            const id = String(Date.now());
            setTemplates((prev) => [...prev, { id, name: file.name.replace(/\.[^.]+$/, '') || 'Şablon', html }]);
            setActiveTemplateId(id);
            toast.success('Şablon yüklendi — bilgilerinizle aynı formatta dolduruldu.');
        };
        reader.readAsText(file);
        e.target.value = '';
    };

    const applyBuiltinTemplate = (t) => {
        const id = `builtin-${t.id}`;
        setTemplates((prev) => prev.filter((x) => x.id !== id));
        setActiveTemplateId(id);
        if (t.bp) setEditor((prev) => ({ ...prev, ...t.bp }));
        toast.success(`"${t.name}" hazır şablonu seçildi — bilgilerinizle dolduruldu.`);
    };

    const fillFromProfile = () => {
        try {
            const raw = localStorage.getItem('authUser');
            const u = raw ? JSON.parse(raw) : {};
            const full = [u.first_name, u.last_name].filter(Boolean).join(' ').trim();
            setSig((prev) => ({
                ...prev,
                full_name: full || prev.full_name,
                email: u.email || prev.email,
                phone: u.phone || prev.phone
            }));
            if (full || u.email || u.phone) toast.success('Ad, e-posta ve telefon profilinizden dolduruldu.');
            else toast.info('Profilde doldurulacak bilgi bulunamadı.');
        } catch (e) {
            toast.error('Profil bilgileri okunamadı.');
        }
    };

    const downloadHTML = useCallback(() => {
        const html = template ? templateHtml : buildSignatureHTML(sig, siteColor, siteLogo, editor);
        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'mail-imzasi.html';
        document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
        toast.success('HTML dosyası indirildi.');
    }, [sig, siteColor, siteLogo, editor, template, templateHtml]);

    const downloadImage = useCallback(() => {
        const src = template ? templateRef.current : previewRef.current;
        if (!src) return;
        const content = template ? src.firstElementChild : src;
        if (!content) return;
        const liveLogo = template ? src.querySelector('img[data-sig-logo]') : null;
        const clone = content.cloneNode(true);
        if (template) {
            clone.querySelectorAll('img[data-sig-logo]').forEach((img) => {
                const c = renderLogoToCanvas(liveLogo || img);
                if (c) img.replaceWith(c);
            });
        } else {
            clone.style.zoom = '1';
            clone.style.transform = 'none';
        }
        const wrap = document.createElement('div');
        wrap.style.padding = '36px';
        wrap.style.background = '#ffffff';
        wrap.style.boxSizing = 'border-box';
        wrap.style.position = 'fixed';
        wrap.style.top = '0';
        wrap.style.left = '-99999px';
        wrap.style.zIndex = '-1';
        wrap.appendChild(clone);
        document.body.appendChild(wrap);
        import('html2canvas').then(({ default: html2canvas }) => html2canvas(wrap, { backgroundColor: '#ffffff', scale: 2, useCORS: true }))
            .then((canvas) => {
                document.body.removeChild(wrap);
                const url = canvas.toDataURL('image/png');
                const a = document.createElement('a'); a.href = url; a.download = 'mail-imzasi.png';
                document.body.appendChild(a); a.click(); document.body.removeChild(a);
                toast.success('Görsel dosya indirildi.');
            })
            .catch(() => {
                document.body.removeChild(wrap);
                toast.error('Görsel indirme başarısız oldu.');
            });
    }, [template]);

    const downloadPdf = useCallback(() => {
        const src = template ? templateRef.current : previewRef.current;
        if (!src) return;
        const content = template ? src.firstElementChild : src;
        if (!content) return;
        const liveLogo = template ? src.querySelector('img[data-sig-logo]') : null;
        const clone = content.cloneNode(true);
        if (template) {
            clone.querySelectorAll('img[data-sig-logo]').forEach((img) => {
                const c = renderLogoToCanvas(liveLogo || img);
                if (c) img.replaceWith(c);
            });
        }
        const wrap = document.createElement('div');
        wrap.style.padding = '36px';
        wrap.style.background = '#ffffff';
        wrap.style.boxSizing = 'border-box';
        wrap.style.position = 'fixed';
        wrap.style.top = '0';
        wrap.style.left = '-99999px';
        wrap.style.zIndex = '-1';
        wrap.appendChild(clone);
        document.body.appendChild(wrap);
        import('html2canvas').then(({ default: html2canvas }) => html2canvas(wrap, { backgroundColor: '#ffffff', scale: 2, useCORS: true }))
            .then(async (canvas) => {
                const { jsPDF } = await import('jspdf');
                const pageW = 595.28;
                const pageH = 841.89;
                const margin = 40;
                const imgW = canvas.width;
                const imgH = canvas.height;
                const maxW = pageW - margin * 2;
                const maxH = pageH - margin * 2;
                const ratio = Math.min(maxW / imgW, maxH / imgH);
                const dw = Math.round(imgW * ratio);
                const dh = Math.round(imgH * ratio);
                const pdf = new jsPDF({ orientation: dw >= dh ? 'landscape' : 'portrait', unit: 'px', format: [pageW, pageH] });
                pdf.addImage(canvas.toDataURL('image/png'), 'PNG', (pageW - dw) / 2, (pageH - dh) / 2, dw, dh);
                pdf.save('mail-imzasi.pdf');
                toast.success('PDF dosyası indirildi.');
            })
            .catch(() => toast.error('PDF indirme başarısız oldu.'))
            .finally(() => { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); });
    }, [template]);

    const copyToClipboard = useCallback(() => {
        const html = template ? templateHtml : buildSignatureHTML(sig, siteColor, siteLogo, editor);
        navigator.clipboard.writeText(html).then(() => toast.success('HTML panoya kopyalandı.')).catch(() => toast.error('Kopyalama başarısız oldu.'));
    }, [sig, siteColor, siteLogo, editor, template, templateHtml]);

    const normalizeUrl = (url) => { const s = String(url || '').trim(); if (!s) return ''; if (/^https?:\/\//i.test(s)) return s; return 'https://' + s; };

    const usedSocialKeys = sig.social_links.map((s) => s.key);
    const availableSocials = SOCIAL_PRESETS.filter((p) => !usedSocialKeys.includes(p.key));

    const effColor = editor.dividerColor || siteColor;
    const socColor = editor.socialColor || siteColor;
    const titleColor = editor.titleColor || siteColor;

    const darkPreview = previewBackdrop === 'koyu';
    const effNameColor = darkPreview ? '#f8fafc' : editor.nameColor;
    const effTitleColor = darkPreview ? '#7dd3fc' : titleColor;
    const effCompanyColor = darkPreview ? '#cbd5e1' : editor.companyColor;
    const effContactColor = darkPreview ? '#cbd5e1' : editor.contactColor;
    const cardBackground = previewBackdrop === 'koyu' ? 'var(--koyu-bg, #16202f)' : previewBackdrop === 'saf' ? 'transparent' : editor.bgColor;

    return (
        <div className="page mail-signature-page">
            <div className="page-header-block">
                <h2 className="page-title"><PenTool size={22} /> Mail İmzası</h2>
                <p className="page-header-desc">E-posta imzanızı oluşturun, canlı önizleme ile kontrol edin ve HTML veya görsel olarak indirin.</p>
            </div>

            <div className="mail-sig-grid">
                <div className="card mail-sig-form">
                    <section className="sig-section">
                        <div className="sig-section-head">
                            <span className="sig-section-step">1</span>
                            <div>
                                <h4>Kişisel Bilgiler</h4>
                                <p>İmzada görünecek temel bilgilerinizi girin</p>
                            </div>
                            <button type="button" className="btn btn-ghost btn-sm sig-profile-fill" onClick={fillFromProfile} title="Ad, e-posta ve telefonu panel profilinden getir">
                                <User size={13} /> Profilden Doldur
                            </button>
                        </div>
                    <div className="sys-field-row">
                        <label className="sys-field"><span>Ad Soyad</span><input type="text" autoComplete="off" value={sig.full_name} onChange={(e) => updateField('full_name', e.target.value)} placeholder="Ahmet Yılmaz" /></label>
                        <label className="sys-field"><span>Unvan</span><input type="text" autoComplete="off" value={sig.job_title} onChange={(e) => updateField('job_title', e.target.value)} placeholder="Yazılım Mühendisi" /></label>
                    </div>
                    <div className="sys-field-row">
                        <label className="sys-field"><span>Şirket</span><input type="text" autoComplete="off" value={sig.company} onChange={(e) => updateField('company', e.target.value)} placeholder="Öztürk A.Ş." /></label>
                        <label className="sys-field"><span>Telefon</span><input type="text" autoComplete="off" value={sig.phone} onChange={(e) => updateField('phone', e.target.value)} placeholder="+90 532 123 45 67" /></label>
                    </div>
                    <div className="sys-field-row">
                        <label className="sys-field"><span>E-Posta</span><input type="email" autoComplete="off" value={sig.email} onChange={(e) => updateField('email', e.target.value)} placeholder="ahmet@ornek.com" /></label>
                        <label className="sys-field"><span>Web Sitesi</span><input type="text" autoComplete="off" value={sig.website} onChange={(e) => updateField('website', e.target.value)} placeholder="ornek.com" /></label>
                    </div>
                    <label className="sys-field"><span>Adres</span><input type="text" autoComplete="off" value={sig.address} onChange={(e) => updateField('address', e.target.value)} placeholder="İstanbul, Türkiye" /></label>
                    <label className="sys-field"><span>Slogan</span><input type="text" autoComplete="off" value={sig.slogan} onChange={(e) => updateField('slogan', e.target.value)} placeholder="Kalite ve Güvenin Adresi" /></label>
                    </section>

                    <section className="sig-section">
                        <div className="sig-section-head">
                            <span className="sig-section-step">2</span>
                            <div>
                                <h4>Sosyal Medya</h4>
                                <p>Hesaplarınızı ekleyin; şablon ve imzada otomatik kullanılır</p>
                            </div>
                        </div>
                    <div className="sig-social-section">
                        <div className="social-manager-layout" style={{ display: 'flex', flexDirection: 'column', padding: 0, gap: 14 }}>
                            {availableSocials.length > 0 && (
                                <div className="social-manager-panel social-manager-panel--form" style={{ border: 'none', background: 'none', padding: 0 }}>
                                    <div className="social-manager-header"><h3>Yeni Hesap Ekle</h3></div>
                                    <div className="social-form-block">
                                        <label className="social-form-label">Platform</label>
                                        <div className="platform-picker-wrap">
                                            <button type="button" className="platform-picker-button" onClick={() => setSocialSelectorOpen((prev) => !prev)}>
                                                <span className="platform-picker-selected">
                                                    {(() => { const opt = SOCIAL_PRESETS.find((p) => p.key === socialFormPlatform); return opt?.icon ? <opt.icon size={16} /> : null; })()}
                                                    <span>{SOCIAL_PRESETS.find((p) => p.key === socialFormPlatform)?.label}</span>
                                                </span>
                                                <ChevronDown size={16} />
                                            </button>
                                            {socialSelectorOpen && (
                                                <div className="platform-picker-menu">
                                                    {availableSocials.map((option) => (
                                                        <button key={option.key} type="button" className="platform-picker-option" onClick={() => { setSocialFormPlatform(option.key); setSocialSelectorOpen(false); }}>
                                                            <option.icon size={16} /><span>{option.label}</span>
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                        <label className="social-form-label">Kullanıcı Adı / Profil Linki</label>
                                        <input type="text" value={socialFormValue} onChange={(e) => setSocialFormValue(e.target.value)} placeholder={SOCIAL_PRESETS.find((p) => p.key === socialFormPlatform)?.placeholder || 'https://...'} />
                                        <button type="button" className="btn btn-primary social-add-button" onClick={() => {
                                            const preset = SOCIAL_PRESETS.find((p) => p.key === socialFormPlatform);
                                            if (!preset || !socialFormValue.trim()) return;
                                            setSig((prev) => ({ ...prev, social_links: [...prev.social_links, { key: preset.key, url: socialFormValue.trim() }] }));
                                            setSocialFormValue('');
                                            const next = availableSocials.find((p) => p.key !== preset.key);
                                            if (next) setSocialFormPlatform(next.key);
                                            setSocialSelectorOpen(false);
                                        }}><Plus size={15} /> Hesabı Ekle</button>
                                    </div>
                                </div>
                            )}
                            <div className="social-manager-panel social-manager-panel--list" style={{ border: 'none', background: 'none', padding: 0 }}>
                                <div className="social-manager-header"><h3>Aktif Hesaplar</h3></div>
                                <div className="social-order-list">
                                    {sig.social_links.map((link) => {
                                        const preset = SOCIAL_PRESETS.find((p) => p.key === link.key);
                                        const Icon = preset?.icon;
                                        return (
                                            <div key={link.key} className="social-order-row" style={{ gridTemplateColumns: '38px minmax(0, 1fr) 28px' }}>
                                                <div className="social-row-icon">{Icon ? <Icon size={18} /> : <span>🔗</span>}</div>
                                                <input type="text" value={link.url} onChange={(e) => { const idx = sig.social_links.findIndex((s) => s.key === link.key); if (idx !== -1) updateSocialLink(idx, e.target.value); }} placeholder={preset?.placeholder || 'https://...'} />
                                                <button type="button" className="social-row-delete" onClick={() => { const idx = sig.social_links.findIndex((s) => s.key === link.key); if (idx !== -1) removeSocialLink(idx); }}>
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        );
                                    })}
                                    {sig.social_links.length === 0 && <p style={{ fontSize: '12px', color: 'var(--text-soft)', textAlign: 'center', padding: '12px 0' }}>Henüz hesap eklenmemiş</p>}
                                </div>
                            </div>
                        </div>
                    </div>
                    </section>

                    </div>

                <div className="mail-sig-preview-col">
                <div className="card mail-sig-preview">
                    <div className="sig-win-bar">
                        <div className="sig-win-dots">
                            <span className="sig-win-dot sig-win-dot--r" />
                            <span className="sig-win-dot sig-win-dot--y" />
                            <span className="sig-win-dot sig-win-dot--g" />
                        </div>
                        <h4 className="sig-win-title"><Eye size={15} /> Canlı Önizleme {dirty && <span className="sig-unsaved-badge" title="Kaydedilmemiş değişiklikler var" />}</h4>
                        <div className="sig-win-spacer" />
                        <div className="sig-win-actions">
                            <button type="button" className="btn btn-ghost btn-sm" onClick={resetAll}>↺ Sıfırla</button>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={copyToClipboard}><Copy size={14} /> Kopyala</button>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={downloadImage}><Download size={14} /> Görsel</button>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={downloadHTML}><Download size={14} /> HTML</button>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={downloadPdf}><FileText size={14} /> PDF</button>
                            <button type="button" className={`btn btn-primary btn-sm${dirty ? ' sig-save--dirty' : ''}`} onClick={handleSave} disabled={saving}><Settings2 size={14} /> {saving ? 'Kaydediliyor...' : 'Kaydet'}</button>
                        </div>
                    </div>

                    <div className="sig-canvas-pane">
                        <div className="sig-preview-stage">
                            <div className="sig-preview-stage-main">
                                {template && (
                                    <div className="sig-template-banner"><Upload size={14} /> Yüklenen şablon kullanılıyor: <b>{template.name}</b> — bilgileriniz bu formatta gösteriliyor.</div>
                                )}

                                <div className={`sig-preview-area sig-preview-area--${previewBackdrop}`}>
                                    {template ? (
                                        <div ref={templateRef} className="sig-template-wrap" style={tplFit.w > 0 ? { width: `${tplFit.w}px`, height: `${tplFit.h}px`, overflow: 'hidden', transform: `scale(${tplFit.r})`, transformOrigin: 'top left', margin: '0 auto' } : undefined}>
                                            <div style={tplFit.w > 0 ? { width: `${tplFit.nw}px` } : undefined} dangerouslySetInnerHTML={{ __html: templateBody }} />
                                        </div>
                                    ) : (
                                    <div ref={previewRef} className={`sig-preview-card sig-preview-card--${editor.layout}${logoDragging ? ' is-dragging' : ''}`}
                                        style={{
                                            fontFamily: editor.fontFamily,
                                            background: cardBackground,
                                            borderRadius: previewBackdrop === 'saf' ? 0 : editor.borderRadius,
                                            border: 'none'
                                    }}>
                                    {(() => {
                                        const logoUrl = previewLogo === 'logo_dark' ? (adminLogos.logo_dark || SITE_LOGO_FALLBACK) : (adminLogos.logo_light || SITE_LOGO_FALLBACK);
                                        const logoImage = (
                                            <img src={logoUrl} alt="Logo" className="sig-preview-logo" onPointerDown={startLogoResize} title="Logoyu sürükleyerek büyültün/küçültün" style={{ maxHeight: editor.logoSize, maxWidth: editor.logoSize * 2, borderRadius: editor.logoRadius, cursor: 'nwse-resize' }} />
                                        );
                                        const logoBlock = editor.showLogo !== false ? (
                                            <div className={`sig-preview-left${logoDragging ? ' is-dragging' : ''}`}
                                                style={{
                                                    marginLeft: editor.logoOffsetX && editor.logoPosition === 'left' ? editor.logoOffsetX : 0,
                                                    marginRight: editor.logoOffsetX && editor.logoPosition === 'right' ? editor.logoOffsetX : 0,
                                                    marginTop: editor.logoOffsetY || 0
                                                }}
                                                onPointerDown={startLogoDrag}
                                                title="Logoyu sürükleyerek konumlandırın">
                                                <span className="sig-drag-handle">◱</span>
                                                {editor.logoLink && sig.website ? (
                                                    <a href={normalizeUrl(sig.website)} target="_blank" rel="noreferrer" style={{ display: 'block', lineHeight: 0 }}>{logoImage}</a>
                                                ) : logoImage}
                                            </div>
                                        ) : null;
                                        const dividerBlock = editor.showDivider && logoBlock ? (
                                            <div className="sig-preview-divider" style={{ background: effColor, width: editor.dividerWidth }} />
                                        ) : null;
                                        const infoBlock = (
                                            <div className="sig-preview-right" style={{ padding: editor.padding, textAlign: editor.textAlign, gap: editor.rowGap }}>
                                                {editor.rowOrder.map((k) => renderInfoRow(k))}
                                            </div>
                                        );
                                        return editor.logoPosition === 'right' && logoBlock ? (
                                            <>
                                                {infoBlock}
                                                {dividerBlock}
                                                {logoBlock}
                                            </>
                                        ) : (
                                            <>
                                                {logoBlock}
                                                {dividerBlock}
                                                {infoBlock}
                                            </>
                                        );
                                    })()}
                                </div>
                            )}
                            </div>

                            {!template && editor.showLogo !== false && (
                                <div className="sig-drag-hint"><span className="sig-drag-handle">◱</span> Logoyu farenle sürükleyerek taşı<br /><button type="button" className="sig-drag-reset" onClick={resetLogoDrag} disabled={!editor.logoOffsetX && !editor.logoOffsetY}>Konumu Sıfırla</button></div>
                            )}
                            </div>

                            <div className="sig-preview-side">
                                <span className="sig-side-label">Zemin</span>
                                {PREVIEW_BACKDROPS.map((b) => {
                                    const BIcon = b.icon;
                                    const active = previewBackdrop === b.key;
                                    return (
                                        <button key={b.key} type="button"
                                            className={`sig-side-btn${active ? ' active' : ''} sig-side-btn--${b.key}`}
                                            onClick={() => setPreviewBackdrop(b.key)}
                                            title={b.desc}>
                                            <BIcon size={15} />
                                            <span>{b.label}</span>
                                        </button>
                                    );
                                })}
                                <div className="sig-side-sep" />
                                <span className="sig-side-label">Logo</span>
                                {SIDE_LOGO_OPTIONS.map((l) => {
                                    const LIcon = l.icon;
                                    const active = previewLogo === l.key;
                                    return (
                                        <button key={l.key} type="button"
                                            className={`sig-side-btn${active ? ' active' : ''}`}
                                            onClick={() => setPreviewLogo(l.key)}
                                            title={l.desc}>
                                            <LIcon size={15} />
                                            <span>{l.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        </div>

                    <div className="sig-menu-bar" ref={menuBarRef}>
                        {EDITOR_MENUS.map((m) => {
                            const MenuIcon = m.icon;
                            const active = activeSection === m.key;
                            return (
                                <button key={m.key} type="button"
                                    className={`sig-menu-btn${active ? ' active' : ''}`}
                                    onClick={(e) => openMenu(m.key, e)}>
                                    <MenuIcon size={14} /> {m.label}
                                </button>
                            );
                        })}
                        {activeSection && (
                            <div className={`sig-menu-pop${menuUp ? ' sig-menu-pop--up' : ''}`} style={{ left: menuLeft }}>
                                <div className="sig-menu-pop-head">
                                    <span>{EDITOR_MENUS.find((m) => m.key === activeSection)?.label || 'Ayarlar?'}</span>
                                    <button type="button" className="sig-menu-close" onClick={() => setActiveSection('')} aria-label="Kapat">✕</button>
                                </div>
                                <div className="sig-editor-panel" style={{ maxHeight: Math.max(80, menuMaxH - 40) }}>
                            <div className={`sig-editor-section${activeSection === 'genel' ? ' open' : ''}`}>
                                <button type="button" className="sig-editor-head" onClick={() => setActiveSection(activeSection === 'genel' ? '' : 'genel')}>
                                    <span>Genel</span>
                                    <ChevronDown size={15} className={`sig-editor-chev${activeSection === 'genel' ? ' open' : ''}`} />
                                </button>
                                {activeSection === 'genel' && (
                                    <div className="sig-editor-body">
                                        <div className="sig-editor-row">
                                            <label className="sig-editor-label">Düzen</label>
                                            <div className="sig-editor-btn-group">
                                                <button type="button" className={`sig-editor-btn ${editor.layout !== 'vertical' ? 'active' : ''}`} onClick={() => updateEditor('layout', 'horizontal')}>Yatay</button>
                                                <button type="button" className={`sig-editor-btn ${editor.layout === 'vertical' ? 'active' : ''}`} onClick={() => updateEditor('layout', 'vertical')}>Dikey</button>
                                            </div>
                                        </div>
                                        <div className="sig-editor-row">
                                            <label className="sig-editor-label">Hizalama</label>
                                            <div className="sig-editor-btn-group">
                                                <button type="button" className={`sig-editor-btn ${editor.textAlign === 'left' ? 'active' : ''}`} onClick={() => updateEditor('textAlign', 'left')}>Sol</button>
                                                <button type="button" className={`sig-editor-btn ${editor.textAlign === 'center' ? 'active' : ''}`} onClick={() => updateEditor('textAlign', 'center')}>Orta</button>
                                                <button type="button" className={`sig-editor-btn ${editor.textAlign === 'right' ? 'active' : ''}`} onClick={() => updateEditor('textAlign', 'right')}>Sağ</button>
                                            </div>
                                        </div>
                                        <div className="sig-editor-row">
                                            <label className="sig-editor-label">Yazı Tipi</label>
                                            <select value={editor.fontFamily} onChange={(e) => updateEditor('fontFamily', e.target.value)}>
                                                <option value="Arial, Helvetica, sans-serif">Arial</option>
                                                <option value="Georgia, serif">Georgia</option>
                                                <option value="Tahoma, Geneva, sans-serif">Tahoma</option>
                                                <option value="Trebuchet MS, sans-serif">Trebuchet MS</option>
                                                <option value="Times New Roman, Times, serif">Times New Roman</option>
                                                <option value="Verdana, Geneva, sans-serif">Verdana</option>
                                                <option value="Segoe UI, Arial, sans-serif">Segoe UI</option>
                                            </select>
                                        </div>
                                        <RangeInput label="Satır Aralığı" value={editor.rowGap} min={0} max={12} onChange={(v) => updateEditor('rowGap', v)} />
                                        <div className="sig-editor-row">
                                            <label className="sig-editor-label">Logo Göster</label>
                                            <Toggle value={editor.showLogo} onChange={(v) => updateEditor('showLogo', v)} />
                                        </div>
                                        {editor.layout !== 'vertical' && (
                                            <div className="sig-editor-row">
                                                <label className="sig-editor-label">Logo Konum</label>
                                                <div className="sig-editor-btn-group">
                                                    <button type="button" className={`sig-editor-btn ${editor.logoPosition === 'left' ? 'active' : ''}`} onClick={() => updateEditor('logoPosition', 'left')}>Sol</button>
                                                    <button type="button" className={`sig-editor-btn ${editor.logoPosition === 'right' ? 'active' : ''}`} onClick={() => updateEditor('logoPosition', 'right')}>Sağ</button>
                                                </div>
                                            </div>
                                        )}
                                        <div className="sig-editor-row">
                                            <label className="sig-editor-label">Logo Tıklanabilir</label>
                                            <Toggle value={editor.logoLink} onChange={(v) => updateEditor('logoLink', v)} />
                                        </div>
                                        <RangeInput label="Logo Boyutu" value={editor.logoSize} min={40} max={300} onChange={(v) => updateEditor('logoSize', v)} />
                                        <RangeInput label="Logo Köşe" value={editor.logoRadius} min={0} max={50} onChange={(v) => updateEditor('logoRadius', v)} />
                                        <RangeInput label="İç Boşluk" value={editor.padding} min={4} max={40} onChange={(v) => updateEditor('padding', v)} />
                                    </div>
                                )}
                            </div>

                            <div className={`sig-editor-section${activeSection === 'kart' ? ' open' : ''}`}>
                                <button type="button" className="sig-editor-head" onClick={() => setActiveSection(activeSection === 'kart' ? '' : 'kart')}>
                                    <span>Kart</span>
                                    <ChevronDown size={15} className={`sig-editor-chev${activeSection === 'kart' ? ' open' : ''}`} />
                                </button>
                                {activeSection === 'kart' && (
                                    <div className="sig-editor-body">
                                        <ColorInput label="Arka Plan" value={editor.bgColor} onChange={(v) => updateEditor('bgColor', v)} />
                                        <RangeInput label="Köşe Yuvarla" value={editor.borderRadius} min={0} max={30} onChange={(v) => updateEditor('borderRadius', v)} />
                                        <RangeInput label="Çerçeve" value={editor.borderWidth} min={0} max={6} onChange={(v) => updateEditor('borderWidth', v)} />
                                        {editor.borderWidth > 0 && <ColorInput label="Çerçeve Renk" value={editor.borderColor} onChange={(v) => updateEditor('borderColor', v)} />}
                                    </div>
                                )}
                            </div>

                            <div className={`sig-editor-section${activeSection === 'sira' ? ' open' : ''}`}>
                                <button type="button" className="sig-editor-head" onClick={() => setActiveSection(activeSection === 'sira' ? '' : 'sira')}>
                                    <span>Sıralama</span>
                                    <ChevronDown size={15} className={`sig-editor-chev${activeSection === 'sira' ? ' open' : ''}`} />
                                </button>
                                {activeSection === 'sira' && (
                                    <div className="sig-editor-body">
                                        <p className="sig-order-hint">Satırların görünme sırasını ok tuşlarıyla değiştirin.</p>
                                        {editor.rowOrder.map((key, idx) => {
                                            const rowDef = ROW_DEFS[key];
                                            return (
                                                <div key={key} className="sig-order-row">
                                                    <span className="sig-order-icon">{rowDef ? <rowDef.icon size={14} /> : <span>•</span>}</span>
                                                    <span className="sig-order-name">{rowDef ? rowDef.label : key}</span>
                                                    <button type="button" className="sig-order-btn" disabled={idx === 0} onClick={() => moveRow(key, -1)} aria-label="Yukarı"><ChevronUp size={14} /></button>
                                                    <button type="button" className="sig-order-btn" disabled={idx === editor.rowOrder.length - 1} onClick={() => moveRow(key, 1)} aria-label="Aşağı"><ChevronDown size={14} /></button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            <div className={`sig-editor-section${activeSection === 'ayrac' ? ' open' : ''}`}>
                                <button type="button" className="sig-editor-head" onClick={() => setActiveSection(activeSection === 'ayrac' ? '' : 'ayrac')}>
                                    <span>Ayraç</span>
                                    <ChevronDown size={15} className={`sig-editor-chev${activeSection === 'ayrac' ? ' open' : ''}`} />
                                </button>
                                {activeSection === 'ayrac' && (
                                    <div className="sig-editor-body">
                                        <div className="sig-editor-row">
                                            <label className="sig-editor-label">Göster</label>
                                            <Toggle value={editor.showDivider} onChange={(v) => updateEditor('showDivider', v)} />
                                        </div>
                                        {editor.showDivider && (
                                            <>
                                                <RangeInput label="Kalınlık" value={editor.dividerWidth} min={1} max={8} onChange={(v) => updateEditor('dividerWidth', v)} />
                                                <ColorInput label="Renk" value={editor.dividerColor} onChange={(v) => updateEditor('dividerColor', v)} placeholder="Site rengi" />
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className={`sig-editor-section${activeSection === 'isim' ? ' open' : ''}`}>
                                <button type="button" className="sig-editor-head" onClick={() => setActiveSection(activeSection === 'isim' ? '' : 'isim')}>
                                    <span>İsim</span>
                                    <ChevronDown size={15} className={`sig-editor-chev${activeSection === 'isim' ? ' open' : ''}`} />
                                </button>
                                {activeSection === 'isim' && (
                                    <div className="sig-editor-body">
                                        <div className="sig-editor-row">
                                            <label className="sig-editor-label">Göster</label>
                                            <Toggle value={editor.showName} onChange={(v) => updateEditor('showName', v)} />
                                        </div>
                                        {editor.showName && (
                                            <>
                                                <RangeInput label="Boyut" value={editor.nameFontSize} min={10} max={30} onChange={(v) => updateEditor('nameFontSize', v)} />
                                                <ColorInput label="Renk" value={editor.nameColor} onChange={(v) => updateEditor('nameColor', v)} />
                                                <div className="sig-editor-row">
                                                    <label className="sig-editor-label">Kalınlık</label>
                                                    <select value={editor.nameFontWeight} onChange={(e) => updateEditor('nameFontWeight', e.target.value)}>
                                                        <option value="normal">Normal</option>
                                                        <option value="600">Yarı Kalın</option>
                                                        <option value="bold">Kalın</option>
                                                    </select>
                                                </div>
                                                <div className="sig-editor-row">
                                                    <label className="sig-editor-label">Büyük Harf</label>
                                                    <Toggle value={editor.nameUppercase} onChange={(v) => updateEditor('nameUppercase', v)} />
                                                </div>
                                                <RangeInput label="Harf Aralığı" value={editor.nameLetterSpacing} min={0} max={3} step={0.1} onChange={(v) => updateEditor('nameLetterSpacing', v)} />
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className={`sig-editor-section${activeSection === 'unvan' ? ' open' : ''}`}>
                                <button type="button" className="sig-editor-head" onClick={() => setActiveSection(activeSection === 'unvan' ? '' : 'unvan')}>
                                    <span>Unvan</span>
                                    <ChevronDown size={15} className={`sig-editor-chev${activeSection === 'unvan' ? ' open' : ''}`} />
                                </button>
                                {activeSection === 'unvan' && (
                                    <div className="sig-editor-body">
                                        <div className="sig-editor-row">
                                            <label className="sig-editor-label">Göster</label>
                                            <Toggle value={editor.showTitle} onChange={(v) => updateEditor('showTitle', v)} />
                                        </div>
                                        {editor.showTitle && (
                                            <>
                                                <RangeInput label="Boyut" value={editor.titleFontSize} min={10} max={24} onChange={(v) => updateEditor('titleFontSize', v)} />
                                                <ColorInput label="Renk" value={editor.titleColor} onChange={(v) => updateEditor('titleColor', v)} placeholder="Site rengi" />
                                                <div className="sig-editor-row">
                                                    <label className="sig-editor-label">Kalınlık</label>
                                                    <select value={editor.titleFontWeight} onChange={(e) => updateEditor('titleFontWeight', e.target.value)}>
                                                        <option value="normal">Normal</option>
                                                        <option value="600">Yarı Kalın</option>
                                                        <option value="bold">Kalın</option>
                                                    </select>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className={`sig-editor-section${activeSection === 'sirket' ? ' open' : ''}`}>
                                <button type="button" className="sig-editor-head" onClick={() => setActiveSection(activeSection === 'sirket' ? '' : 'sirket')}>
                                    <span>Şirket</span>
                                    <ChevronDown size={15} className={`sig-editor-chev${activeSection === 'sirket' ? ' open' : ''}`} />
                                </button>
                                {activeSection === 'sirket' && (
                                    <div className="sig-editor-body">
                                        <div className="sig-editor-row">
                                            <label className="sig-editor-label">Göster</label>
                                            <Toggle value={editor.showCompany} onChange={(v) => updateEditor('showCompany', v)} />
                                        </div>
                                        {editor.showCompany && (
                                            <>
                                                <RangeInput label="Boyut" value={editor.companyFontSize} min={10} max={24} onChange={(v) => updateEditor('companyFontSize', v)} />
                                                <ColorInput label="Renk" value={editor.companyColor} onChange={(v) => updateEditor('companyColor', v)} />
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className={`sig-editor-section${activeSection === 'iletisim' ? ' open' : ''}`}>
                                <button type="button" className="sig-editor-head" onClick={() => setActiveSection(activeSection === 'iletisim' ? '' : 'iletisim')}>
                                    <span>İletişim</span>
                                    <ChevronDown size={15} className={`sig-editor-chev${activeSection === 'iletisim' ? ' open' : ''}`} />
                                </button>
                                {activeSection === 'iletisim' && (
                                    <div className="sig-editor-body">
                                        <div className="sig-editor-row">
                                            <label className="sig-editor-label">Göster</label>
                                            <Toggle value={editor.showContacts} onChange={(v) => updateEditor('showContacts', v)} />
                                        </div>
                                        {editor.showContacts && (
                                            <>
                                                <RangeInput label="Boyut" value={editor.contactFontSize} min={10} max={20} onChange={(v) => updateEditor('contactFontSize', v)} />
                                                <ColorInput label="Renk" value={editor.contactColor} onChange={(v) => updateEditor('contactColor', v)} />
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className={`sig-editor-section${activeSection === 'sosyal' ? ' open' : ''}`}>
                                <button type="button" className="sig-editor-head" onClick={() => setActiveSection(activeSection === 'sosyal' ? '' : 'sosyal')}>
                                    <span>Sosyal Medya</span>
                                    <ChevronDown size={15} className={`sig-editor-chev${activeSection === 'sosyal' ? ' open' : ''}`} />
                                </button>
                                {activeSection === 'sosyal' && (
                                    <div className="sig-editor-body">
                                        <div className="sig-editor-row">
                                            <label className="sig-editor-label">Göster</label>
                                            <Toggle value={editor.showSocial} onChange={(v) => updateEditor('showSocial', v)} />
                                        </div>
                                        {editor.showSocial && (
                                            <>
                                                <RangeInput label="Boyut" value={editor.socialFontSize} min={8} max={18} onChange={(v) => updateEditor('socialFontSize', v)} />
                                                <RangeInput label="Boşluk" value={editor.socialGap} min={4} max={24} onChange={(v) => updateEditor('socialGap', v)} />
                                                <ColorInput label="Renk" value={editor.socialColor} onChange={(v) => updateEditor('socialColor', v)} placeholder="Site rengi" />
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                            </div>
                            </div>
                        )}
                        </div>
                    </div>
                    <div className="card sig-templates-card">
                        <div className="sig-templates-head" onClick={() => setTemplatesOpen((v) => !v)} style={{ cursor: 'pointer' }}>
                            <div>
                                <h4 className="sig-templates-title"><PenTool size={15} /> Şablonlar</h4>
                                <p className="sig-templates-sub">Hazır şablondan seçin veya kendi HTML dosyanızı yükleyin</p>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <label className="btn btn-secondary btn-sm sig-template-btn" style={{ margin: 0, cursor: 'pointer' }} onClick={(e) => e.stopPropagation()}>
                                    <Upload size={13} /> HTML Yükle
                                    <input type="file" accept=".html,.htm,.txt" style={{ display: 'none' }} onChange={onTemplateFile} />
                                </label>
                                <ChevronDown size={16} className={`sig-editor-chev${templatesOpen ? ' open' : ''}`} />
                            </div>
                        </div>
                        {templatesOpen && (
                            <>
                        <div className="sig-builtin-grid">
                            {BUILTIN_TEMPLATES.map((t) => {
                                const bid = `builtin-${t.id}`;
                                const isActive = activeTemplateId === bid;
                                return (
                                    <button key={t.id} type="button" className={`sig-builtin-card${isActive ? ' active' : ''}`} onClick={() => { if (isActive) setActiveTemplateId(null); else applyBuiltinTemplate(t); }}>
                                        {isActive && <span className="sig-builtin-card-check">✓ Seçili</span>}
                                        <SigTemplateThumb t={t} sig={sig} siteLogo={siteLogo} />
                                        <div className="sig-builtin-card-info">
                                            <span className="sig-builtin-card-name">{t.name}</span>
                                            <span className="sig-builtin-card-desc">{t.desc}</span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                        {templates.length > 0 && (
                            <div className="sig-template-list">
                                {templates.map((t) => (
                                    <div key={t.id} className={`sig-template-item${t.id === activeTemplateId ? ' active' : ''}`}>
                                        <button type="button" className="sig-template-item-main" onClick={() => setActiveTemplateId(t.id === activeTemplateId ? null : t.id)}>
                                            <span className="sig-template-radio" />
                                            <span className="sig-template-name">{t.name}</span>
                                        </button>
                                        <button type="button" className="sig-template-del" onClick={() => {
                                            setTemplates((prev) => prev.filter((x) => x.id !== t.id));
                                            if (activeTemplateId === t.id) setActiveTemplateId(null);
                                        }} aria-label="Sil"><Trash2 size={13} /></button>
                                    </div>
                                ))}
                            </div>
                        )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MailSignaturePage;
