export const DEFAULT_THEME = {
    primary: '#4f46e5',
    secondary: '#10b981',
    fontFamily: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
};

export const isValidHex = (value) => /^#?(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(String(value || '').trim());

const clampChannel = (value) => Math.max(0, Math.min(255, value));

export const normalizeHexColor = (value, fallback = '') => {
    let color = String(value ?? '').trim();
    if (!color) return fallback;
    if (!color.startsWith('#')) {
        if (/^[0-9a-fA-F]+$/.test(color)) color = `#${color}`;
        else return fallback;
    }

    const body = color.slice(1);

    if (/^[0-9a-fA-F]{3}$/.test(body)) {
        return `#${body.split('').map((ch) => ch + ch).join('')}`;
    }
    if (/^[0-9a-fA-F]{6}$/.test(body)) {
        return `#${body}`;
    }
    if (/^[0-9a-fA-F]{8}$/.test(body)) {
        return `#${body.slice(0, 6)}`;
    }

    // Yazarken anlÄ±k Ã¶nizleme: eksik haneleri sÄ±fÄ±rla tamamla (#f -> #f00000)
    if (/^[0-9a-fA-F]{1,5}$/.test(body)) {
        const padded = body.padEnd(6, '0');
        if (body.length <= 5 && padded.length === 6) {
            return body.length >= 2 ? `#${padded}` : fallback;
        }
    }

    return fallback;
};

export const lightenHex = (hex, amount = 0.18) => {
    const value = normalizeHexColor(hex);
    if (!value) return String(hex);
    const body = value.replace('#', '');
    const mix = (channel) => {
        const lightened = channel + (255 - channel) * amount;
        return Math.round(clampChannel(lightened)).toString(16).padStart(2, '0');
    };
    const r = parseInt(body.slice(0, 2), 16);
    const g = parseInt(body.slice(2, 4), 16);
    const b = parseInt(body.slice(4, 6), 16);
    return `#${mix(r)}${mix(g)}${mix(b)}`;
};

export const applyTheme = ({ primary, secondary, fontFamily } = {}) => {
    const root = document.documentElement;

    const normalizedPrimary = normalizeHexColor(primary);
    if (normalizedPrimary) {
        root.style.setProperty('--primary', normalizedPrimary);
        root.style.setProperty('--primary-2', lightenHex(normalizedPrimary));
    }

    const normalizedSecondary = normalizeHexColor(secondary);
    if (normalizedSecondary) {
        root.style.setProperty('--success', normalizedSecondary);
    }

    if (fontFamily && String(fontFamily).trim()) {
        root.style.setProperty('--theme-font', String(fontFamily).trim());
    }
};

