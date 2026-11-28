const pool = require('../config/db');

const safeJson = (value, fallback) => {
    if (value === undefined || value === null || value === '') return fallback;
    if (typeof value === 'object') return value;
    try {
        const parsed = JSON.parse(value);
        return parsed === null ? fallback : parsed;
    } catch (error) {
        return fallback;
    }
};

const resolveTrans = (translations, key, fallback, lang = 'tr') => {
    const all = safeJson(translations, {});
    const value = all?.[lang]?.[key] ?? all?.en?.[key];
    return value === undefined || value === null || value === '' ? fallback : value;
};

const contentModules = {
    emlak: ['property_type', 'price', 'rooms', 'bathrooms', 'floor', 'area_m2', 'heating', 'furnished', 'status_label', 'features', 'is_featured'],
    projects: ['category', 'location', 'start_date', 'end_date', 'progress', 'budget', 'status_label', 'is_featured'],
    partners: ['category', 'rating', 'website'],
    faqs: ['category'],
    blogs: ['author', 'published_at', 'reading_time', 'is_featured', 'tags'],
    team: ['position', 'email', 'phone', 'rating', 'is_featured']
};

const getModuleRows = async (table, activeOnly = true) => {
    try {
        const [rows] = await pool.query(
            `SELECT * FROM ${table}
             WHERE deleted_at IS NULL${activeOnly ? ' AND active = 1' : ''}
             ORDER BY sort_order ASC, id ASC`
        );
        return rows.map((row) => ({
            ...row,
            translations: safeJson(row.translations, {}),
            extra: safeJson(row.extra, {})
        }));
    } catch (error) {
        console.error(`Public content module fetch failed (${table}):`, error.message);
        return [];
    }
};

const mapModuleItem = (row) => {
    const extra = row.extra || {};
    const title = resolveTrans(row.translations, 'title', row.title);
    const description = resolveTrans(row.translations, 'description', extra.description || '');
    return {
        id: row.id,
        title,
        originalTitle: row.title,
        description,
        image: row.image,
        active: row.active,
        sort_order: row.sort_order,
        extra,
        translations: row.translations
    };
};

const mapFaq = (row) => ({
    id: row.id,
    question: resolveTrans(row.translations, 'title', row.title),
    answer: resolveTrans(row.translations, 'answer', row.extra?.answer || ''),
    category: row.extra?.category || '',
    sort_order: row.sort_order
});

const mapProperty = (row) => ({
    ...mapModuleItem(row),
    property_type: row.extra?.property_type || '',
    price: row.extra?.price || '',
    location: resolveTrans(row.translations, 'location', row.extra?.location || ''),
    rooms: row.extra?.rooms || '',
    bathrooms: row.extra?.bathrooms || '',
    floor: row.extra?.floor || '',
    area_m2: row.extra?.area_m2 || '',
    heating: row.extra?.heating || '',
    furnished: row.extra?.furnished || false,
    status_label: row.extra?.status_label || '',
    features: row.extra?.features || [],
    gallery: row.extra?.gallery || [],
    is_featured: row.extra?.is_featured || false
});

const mapBlog = (row) => ({
    ...mapModuleItem(row),
    excerpt: resolveTrans(row.translations, 'excerpt', row.extra?.excerpt || ''),
    content: resolveTrans(row.translations, 'content', row.extra?.content || ''),
    author: row.extra?.author || '',
    published_at: row.extra?.published_at || row.created_at,
    reading_time: row.extra?.reading_time || '',
    tags: row.extra?.tags || [],
    is_featured: row.extra?.is_featured || false
});

const mapTeam = (row) => ({
    id: row.id,
    name: resolveTrans(row.translations, 'title', row.title),
    position: resolveTrans(row.translations, 'position', row.extra?.position || ''),
    photo: row.image,
    bio: resolveTrans(row.translations, 'bio', row.extra?.bio || ''),
    email: row.extra?.email || '',
    phone: row.extra?.phone || '',
    rating: row.extra?.rating || 0,
    is_featured: row.extra?.is_featured || false
});

exports.getSiteData = async (req, res, next) => {
    try {
        const [settingRows] = await pool.query(
            `SELECT key_name, key_value, group_name FROM site_settings`
        );

        const settingsMap = settingRows.reduce((acc, row) => {
            acc[row.key_name] = row.key_value;
            return acc;
        }, {});

        const landing = safeJson(settingsMap.landing_content, null);

        const [socialRows] = await pool.query(
            `SELECT platform, url FROM social_media WHERE status = 1 ORDER BY sort_order ASC, id ASC`
        );

        const [sliderRows] = await pool.query(
            `SELECT id, type, title, subtitle, description, web_image, mobile_image, link_url, link_title, sort_order
             FROM sliders
             WHERE deleted_at IS NULL AND status = 1
             ORDER BY sort_order ASC, id ASC`
        );

        const [galleryRows] = await pool.query(
            `SELECT id, image, title, description, sort_order FROM gallery_photos
             WHERE deleted_at IS NULL AND status = 1
             ORDER BY sort_order ASC, id ASC`
        );

        const [emlakRows, projectRows, partnerRows, faqRows, blogRows, teamRows] = await Promise.all([
            getModuleRows('emlak'),
            getModuleRows('projects'),
            getModuleRows('partners'),
            getModuleRows('faqs'),
            getModuleRows('blogs'),
            getModuleRows('team')
        ]);

        const [pageRows] = await pool.query(
            `SELECT p.id, p.slug, p.parent_id, p.cover_image, p.icon_code, p.icon_image,
                    p.show_in_menu, p.show_in_footer, p.sort_order,
                    ct.title, ct.summary, ct.content,
                    ct.seo_title, ct.seo_description, ct.seo_keywords
             FROM pages p
             LEFT JOIN content_translations ct
                ON ct.rel_type = 'page' AND ct.rel_id = p.id AND ct.lang_code = 'tr'
             WHERE p.deleted_at IS NULL AND p.status = 1
             ORDER BY p.sort_order ASC, p.id ASC`
        );

        const settings = {
            site_title: settingsMap.site_title || 'Salify PMS',
            site_description: settingsMap.site_description || '',
            site_slogan: settingsMap.site_slogan || '',
            keywords: settingsMap.keywords || '',
            logo_light: settingsMap.logo_light || '',
            logo_dark: settingsMap.logo_dark || '',
            favicon: settingsMap.favicon || '',
            theme_primary_color: settingsMap.theme_primary_color || '#6366f1',
            theme_secondary_color: settingsMap.theme_secondary_color || '#06b6d4',
            font_family: settingsMap.font_family || 'Plus Jakarta Sans',
            maintenance_mode: settingsMap.maintenance_mode === '1' || settingsMap.maintenance_mode === 'true',
            copyright_text: settingsMap.copyright_text || '',
            default_language: settingsMap.default_language || 'tr'
        };

        return res.status(200).json({
            success: true,
            data: {
                settings,
                landing,
                social: socialRows,
                sliders: sliderRows,
                gallery: galleryRows,
                properties: emlakRows.map(mapProperty),
                projects: projectRows.map(mapModuleItem),
                partners: partnerRows.map(mapModuleItem),
                faqs: faqRows.map(mapFaq),
                blogs: blogRows.map(mapBlog),
                team: teamRows.map(mapTeam),
                pages: pageRows,
                meta: {
                    generated_at: new Date().toISOString()
                }
            }
        });
    } catch (error) {
        next(error);
    }
};

exports.submitContactMessage = async (req, res, next) => {
    try {
        const {
            full_name: fullName,
            email,
            phone,
            subject,
            message,
            form_type: formType
        } = req.body || {};

        if (!fullName || !String(fullName).trim() || !message || !String(message).trim()) {
            return res.status(400).json({
                success: false,
                message: 'Ad soyad ve mesaj alanları zorunludur.'
            });
        }

        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
            return res.status(400).json({ success: false, message: 'Geçerli bir e-posta adresi giriniz.' });
        }

        const ipAddress = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || null;

        const [result] = await pool.query(
            `INSERT INTO contact_messages (form_type, full_name, email, phone, subject, message, ip_address)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                String(formType || 'contact_form').slice(0, 100),
                String(fullName).trim().slice(0, 200),
                email ? String(email).trim().slice(0, 255) : null,
                phone ? String(phone).trim().slice(0, 50) : null,
                subject ? String(subject).trim().slice(0, 255) : null,
                String(message).trim(),
                ipAddress ? String(ipAddress).slice(0, 45) : null
            ]
        );

        return res.status(201).json({
            success: true,
            message: 'Mesajınız alındı. En kısa sürede size dönüş yapacağız.',
            data: { id: result.insertId }
        });
    } catch (error) {
        next(error);
    }
};

exports.subscribeNewsletter = async (req, res, next) => {
    try {
        const { email, full_name: fullName } = req.body || {};

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
            return res.status(400).json({ success: false, message: 'Geçerli bir e-posta adresi giriniz.' });
        }

        await pool.query(
            `INSERT INTO newsletter (email, full_name, status)
             VALUES (?, ?, 1)
             ON DUPLICATE KEY UPDATE status = 1, full_name = VALUES(full_name)`,
            [String(email).trim().toLowerCase().slice(0, 255), fullName ? String(fullName).trim().slice(0, 200) : null]
        );

        return res.status(200).json({
            success: true,
            message: 'E-bülten aboneliğiniz kaydedildi.'
        });
    } catch (error) {
        next(error);
    }
};

exports.getPageBySlug = async (req, res, next) => {
    try {
        const { slug } = req.params;
        const [rows] = await pool.query(
            `SELECT p.id, p.slug, p.parent_id, p.cover_image, p.icon_code, p.icon_image,
                    p.show_in_menu, p.show_in_footer, p.sort_order,
                    ct.title, ct.summary, ct.content,
                    ct.seo_title, ct.seo_description, ct.seo_keywords
             FROM pages p
             LEFT JOIN content_translations ct
                ON ct.rel_type = 'page' AND ct.rel_id = p.id AND ct.lang_code = 'tr'
             WHERE p.deleted_at IS NULL AND p.status = 1 AND p.slug = ?
             LIMIT 1`,
            [String(slug || '').trim()]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'Sayfa bulunamadı.' });
        return res.status(200).json({ success: true, data: rows[0] });
    } catch (error) {
        next(error);
    }
};
