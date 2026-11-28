const pool = require('../config/db');

const CT_COLUMNS = ['title', 'subtitle', 'short_title', 'button_label', 'summary', 'content', 'seo_title', 'seo_description', 'seo_keywords', 'og_title', 'og_description'];

// Kaynak alan -> content_translations kolonu eslestirmesi
const FIELD_MAPS = {
    page: {
        title: 'title',
        subtitle: 'subtitle',
        short_title: 'short_title',
        button_label: 'button_label',
        summary: 'summary',
        content: 'content',
        seo_title: 'seo_title',
        seo_description: 'seo_description',
        seo_keywords: 'seo_keywords',
        og_title: 'og_title',
        og_description: 'og_description'
    },
    category: {
        title: 'title',
        short_title: 'short_title',
        summary: 'summary',
        content: 'content',
        seo_title: 'seo_title',
        seo_description: 'seo_description',
        seo_keywords: 'seo_keywords'
    },
    slider: {
        title: 'title',
        subtitle: 'short_title',
        description: 'content'
    },
    gallery_photo: {
        title: 'title',
        description: 'content'
    },
    department: {
        name: 'title',
        description: 'content'
    },
    branch: {
        name: 'title'
    }
};

const LANG_PATTERN = /^[a-z]{2}(-[a-z]{2})?$/i;
const MAX_TEXT_LENGTH = 100000;

exports.getFieldMap = (relType) => FIELD_MAPS[relType] || null;

// Gelen translations nesnesini temizler: { en: { title: '...', ... }, de: {} }
exports.sanitizeTranslations = (raw, relType) => {
    const fieldMap = FIELD_MAPS[relType];
    if (!fieldMap || !raw || typeof raw !== 'object' || Array.isArray(raw)) {
        return null;
    }

    const result = {};

    Object.entries(raw).forEach(([lang, fields]) => {
        if (!LANG_PATTERN.test(String(lang))) return;
        if (!fields || typeof fields !== 'object' || Array.isArray(fields)) return;

        const cleaned = {};
        let hasValue = false;

        Object.entries(fields).forEach(([field, value]) => {
            if (!fieldMap[field]) return;
            const text = value === null || value === undefined ? '' : String(value);
            if (text.length > MAX_TEXT_LENGTH) return;
            cleaned[field] = text;
            hasValue = true;
        });

        if (hasValue) result[String(lang).toLowerCase()] = cleaned;
    });

    return Object.keys(result).length ? result : null;
};

// JSON kolonlu tablolar icin: dogrudan saklanacak JSON string
exports.toJsonColumnValue = (raw, relType) => {
    const sanitized = exports.sanitizeTranslations(raw, relType);
    return sanitized ? JSON.stringify(sanitized) : null;
};

// content_translations tablosuna upsert
exports.saveEntityTranslations = async (relType, relId, raw) => {
    const fieldMap = FIELD_MAPS[relType];
    const sanitized = exports.sanitizeTranslations(raw, relType);

    if (!fieldMap || !sanitized) return;

    for (const [langCode, fields] of Object.entries(sanitized)) {
        const row = { rel_type: relType, rel_id: relId, lang_code: langCode };
        CT_COLUMNS.forEach((column) => { row[column] = null; });
        Object.entries(fields).forEach(([field, value]) => {
            row[fieldMap[field]] = value === '' ? null : value;
        });

        await pool.query(
            `INSERT INTO content_translations (${Object.keys(row).join(', ')})
             VALUES (${Object.keys(row).map(() => '?').join(', ')})
             ON DUPLICATE KEY UPDATE
               ${CT_COLUMNS.map((column) => `${column} = VALUES(${column})`).join(', ')}`,
            Object.values(row)
        );
    }
};

// Bir rel_type icin tum cevirileri gruplanmis dondurur: { rel_id: { lang: {...} } }
exports.getGroupedTranslations = async (relType) => {
    const fieldMap = FIELD_MAPS[relType];
    if (!fieldMap) return {};

    const [rows] = await pool.query(
        `SELECT rel_id, lang_code, ${CT_COLUMNS.join(', ')}
         FROM content_translations
         WHERE rel_type = ?`,
        [relType]
    );

    const map = {};
    rows.forEach((row) => {
        const entry = {};
        let hasValue = false;
        Object.values(fieldMap).forEach((column) => {
            if (row[column] !== null && row[column] !== undefined && row[column] !== '') {
                entry[column] = row[column];
                hasValue = true;
            }
        });
        if (!hasValue) return;
        map[row.rel_id] = map[row.rel_id] || {};
        map[row.rel_id][row.lang_code] = entry;
    });

    return map;
};
