const db = require('../config/db');

const MODULE_TR = {
    settings: 'Site Ayarları',
    system: 'Sistem Ayarları',
    users: 'Kullanıcılar',
    roles: 'Roller ve Yetkiler',
    pages: 'Sayfalar',
    media: 'Medya Kütüphanesi',
    sliders: 'Slider',
    gallery: 'Foto Galeri',
    branches: 'Şubeler ve Departmanlar',
    categories: 'Kategoriler',
    'bank-accounts': 'Banka Hesapları',
    forms: 'Formlar',
    messages: 'Mesajlar',
    dashboard: 'Panel',
    auth: 'Oturum',
    general: 'Genel'
};

const METHOD_ACTION_TR = {
    POST: 'oluşturma',
    PUT: 'güncelleme',
    PATCH: 'güncelleme',
    DELETE: 'silme'
};

const ACTION_VERB_TR = {
    create: 'oluşturma',
    update: 'güncelleme',
    delete: 'silme',
    login: 'giriş',
    logout: 'çıkış'
};

const getClientIp = (req) => {
    const forwarded = req.headers['x-forwarded-for'];
    let ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded)
        || req.headers['x-real-ip']
        || req.ip
        || '';

    ip = String(ip).trim();
    if (ip.includes(',')) ip = ip.split(',')[0].trim();
    if (ip.startsWith('::ffff:')) ip = ip.slice(7);
    if (ip === '::1') ip = '127.0.0.1';

    return ip;
};

const buildTurkishDetails = (methodOrAction, url, recordId) => {
    const moduleMatch = String(url || '').match(/\/admin\/([^/?]+)/);
    const moduleKey = moduleMatch ? moduleMatch[1] : 'general';
    const moduleTr = MODULE_TR[moduleKey] || moduleKey;
    const methodKey = String(methodOrAction || '').toUpperCase();
    const actionTr = METHOD_ACTION_TR[methodKey] || String(methodOrAction || 'işlem').toLowerCase();

    return `${moduleTr} ${actionTr} işlemi${recordId ? ` - Kayıt #${recordId}` : ''}`;
};

const logActivity = async ({ userId, action, module, recordId, ipAddress, details, oldValues, newValues }) => {
    try {
        await db.query(
            `INSERT INTO activity_logs (user_id, action, module, record_id, ip_address, details, old_values, new_values)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                userId ?? null,
                action,
                module,
                recordId ?? null,
                ipAddress || 'unknown',
                details || '',
                oldValues ? JSON.stringify(oldValues) : null,
                newValues ? JSON.stringify(newValues) : null
            ]
        );
    } catch (error) {
        console.error('Activity log error:', error.message);
    }
};

const activityLogger = (options = {}) => {
    return async (req, res, next) => {
        const originalSend = res.send;

        res.send = function (body) {
            const statusCode = res.statusCode;
            const action = options.action || 'update';
            const module = options.module || 'general';
            if (statusCode >= 200 && statusCode < 300 && req.user) {
                logActivity({
                    userId: req.user.id,
                    action,
                    module,
                    recordId: options.recordId || req.params.id || null,
                    ipAddress: getClientIp(req),
                    details: `${MODULE_TR[module] || module} ${ACTION_VERB_TR[action] || action} işlemi başarıyla gerçekleştirildi.`,
                    oldValues: options.oldValues || null,
                    newValues: options.newValues || null
                });
            }

            return originalSend.call(this, body);
        };

        next();
    };
};

const SENSITIVE_KEY_PATTERN = /password|secret|token|sifre|şifre/i;
const MAX_VALUE_LENGTH = 2000;

const sanitizePayload = (payload) => {
    if (!payload || typeof payload !== 'object') return null;

    const clean = JSON.stringify(payload, (key, value) => (
        SENSITIVE_KEY_PATTERN.test(key) ? '[gizlendi]' : value
    ));

    if (!clean || clean === '{}') return null;
    return clean.length > MAX_VALUE_LENGTH ? `${clean.slice(0, MAX_VALUE_LENGTH)}...` : JSON.parse(clean);
};

const requestActivityLogger = () => (req, res, next) => {
    res.on('finish', () => {
        try {
            if (req.method === 'GET' && !req.query.force_log) return;
            if (res.statusCode < 200 || res.statusCode >= 300) return;
            if (!req.user) return;

            const method = req.method.toUpperCase();
            const actionMap = { POST: 'create', PUT: 'update', PATCH: 'update', DELETE: 'delete' };
            const action = actionMap[method] || req.method.toLowerCase();

            const moduleMatch = String(req.originalUrl || '').match(/\/admin\/([^/?]+)/);
            const module = moduleMatch ? moduleMatch[1] : 'general';

            logActivity({
                userId: req.user.id,
                action,
                module,
                recordId: req.params.id || null,
                ipAddress: getClientIp(req),
                details: buildTurkishDetails(method, req.originalUrl, req.params.id),
                newValues: sanitizePayload(req.body)
            });
        } catch (error) {
            console.error('Request activity logger error:', error.message);
        }
    });

    next();
};

const translateLegacyDetails = (details) => {
    const text = String(details || '').trim();

    let match = /^(POST|PUT|PATCH|DELETE)\s+(.+)$/.exec(text);
    if (match) return buildTurkishDetails(match[1], match[2], null);

    match = /^(\S+) action executed successfully\.$/.exec(text);
    if (match) return `${MODULE_TR[match[1]] || match[1]} işlemi başarıyla gerçekleştirildi.`;

    match = /^User (.+?) logged in successfully\.$/.exec(text);
    if (match) return `${match[1]} kullanıcısı giriş yaptı.`;

    if (/^User logged out successfully\.$/.test(text)) return 'Kullanıcı çıkış yaptı.';

    return details;
};

module.exports = { logActivity, activityLogger, requestActivityLogger, getClientIp, buildTurkishDetails, translateLegacyDetails };
