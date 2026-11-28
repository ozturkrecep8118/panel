const pool = require('../config/db');

// Basit içerik/ayar modülleri: site_settings tablosunda tek JSON anahtarı altında saklanır.
const SIMPLE_MODULES = {
    cookiePolicy: {
        defaults: {
            active: false,
            title: '',
            content: '',
            translations: {}
        }
    },
    googleTranslate: {
        defaults: {
            active: false,
            layout: 'floating',
            pageLanguage: '',
            languages: [],
            autoDisplay: true,
            position: 'bottom-right',
            embedCode: ''
        }
    },
    instagramFeed: {
        defaults: {
            active: false,
            url: '',
            username: '',
            embedCode: ''
        }
    },
    facebookFeed: {
        defaults: {
            active: false,
            url: '',
            page: '',
            embedCode: ''
        }
    }
};

const deriveCleanName = (value, domain) => String(value || '')
    .trim()
    .replace(/^@/, '')
    .replace(new RegExp(`^https?://(?:www\\.)?${domain}/`, 'i'), '')
    .replace(/[/?#].*$/, '');

const buildIgEmbed = (username) =>
    `<iframe src="https://www.instagram.com/${username}/embed/" width="100%" height="480" style="border:0;max-width:540px" scrolling="no" allowtransparency="true"></iframe>`;

const buildFbEmbed = (page) =>
    `<div id="fb-root"></div>\n<script async defer crossorigin="anonymous" src="https://connect.facebook.net/tr_TR/sdk.js#xfbml=1&version=v21.0"></script>\n<div class="fb-page" data-href="https://www.facebook.com/${page}" data-tabs="timeline" data-width="500" data-height="600" data-small-header="false" data-adapt-container-width="true" data-hide-cover="false" data-show-facepile="true"></div>`;

const GT_POSITIONS = {
    'top-left': 'TOP_LEFT',
    'top-right': 'TOP_RIGHT',
    'bottom-left': 'BOTTOM_LEFT',
    'bottom-right': 'BOTTOM_RIGHT'
};

const buildGtSnippet = (cfg = {}) => {
    const pageLanguage = String(cfg.pageLanguage || 'tr').trim();
    const included = (Array.isArray(cfg.languages) ? cfg.languages : []).filter(Boolean).join(',');
    const layout = String(cfg.layout || 'floating');
    const opts = [`pageLanguage: '${pageLanguage}'`, `autoDisplay: ${cfg.autoDisplay !== false}`];
    if (included) opts.push(`includedLanguages: '${included}'`);
    if (layout === 'horizontal') {
        opts.push('layout: google.translate.TranslateElement.InlineLayout.HORIZONTAL');
    } else if (layout === 'inline') {
        opts.push('layout: google.translate.TranslateElement.InlineLayout.SIMPLE');
    } else {
        opts.push(
            'layout: google.translate.TranslateElement.InlineLayout.VERTICAL',
            `position: google.translate.TranslateElement.FloatPosition.${GT_POSITIONS[cfg.position] || 'BOTTOM_RIGHT'}`
        );
    }
    return `<div id="google_translate_element"></div>\n<script type="text/javascript">\nfunction googleTranslateElementInit() {\n    new google.translate.TranslateElement({\n        ${opts.join(',\n        ')}\n    }, 'google_translate_element');\n}\n</script>\n<script type="text/javascript" src="//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"></script>`;
};

const settingKey = (module) => `simple_content_${module}`;

const parseJson = (value, fallback) => {
    if (!value) return fallback;
    try {
        const parsed = JSON.parse(value);
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : fallback;
    } catch (e) {
        return fallback;
    }
};

const mergeDefaults = (module, saved) => {
    const defaults = SIMPLE_MODULES[module].defaults;
    return { ...defaults, ...(saved || {}) };
};

exports.getSimpleContent = async (req, res, next) => {
    try {
        const { module } = req.params;
        if (!SIMPLE_MODULES[module]) {
            return res.status(404).json({ success: false, message: 'Modül bulunamadı.' });
        }

        const [rows] = await pool.query(
            `SELECT key_value FROM site_settings WHERE key_name = ? LIMIT 1`,
            [settingKey(module)]
        );

        const saved = rows.length ? parseJson(rows[0].key_value, {}) : {};
        return res.status(200).json({
            success: true,
            data: mergeDefaults(module, saved)
        });
    } catch (error) {
        next(error);
    }
};

exports.updateSimpleContent = async (req, res, next) => {
    try {
        const { module } = req.params;
        if (!SIMPLE_MODULES[module]) {
            return res.status(404).json({ success: false, message: 'Modül bulunamadı.' });
        }

        const payload = req.body?.data && typeof req.body.data === 'object'
            ? req.body.data
            : (req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {});

        const merged = mergeDefaults(module, payload);

        if (module === 'instagramFeed') {
            const username = deriveCleanName(merged.username, 'instagram\\.com');
            if (username) {
                if (!String(merged.url || '').trim()) {
                    merged.url = `https://instagram.com/${username}`;
                }
                if (!String(merged.embedCode || '').trim()) {
                    merged.embedCode = buildIgEmbed(username);
                }
            }
        }

        if (module === 'facebookFeed') {
            const page = deriveCleanName(merged.page, 'facebook\\.com');
            if (page) {
                if (!String(merged.url || '').trim()) {
                    merged.url = `https://www.facebook.com/${page}`;
                }
                if (!String(merged.embedCode || '').trim()) {
                    merged.embedCode = buildFbEmbed(page);
                }
            }
        }

if (module === 'googleTranslate') {
            merged.embedCode = buildGtSnippet(merged);
        }

        await pool.query(
            `INSERT INTO site_settings (key_name, key_value, group_name)
             VALUES (?, ?, 'content')
             ON DUPLICATE KEY UPDATE key_value = VALUES(key_value), group_name = VALUES(group_name)`,
            [settingKey(module), JSON.stringify(merged)]
        );

        return res.status(200).json({ success: true, message: 'İçerik kaydedildi.', data: merged });
    } catch (error) {
        next(error);
    }
};
