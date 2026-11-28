const pool = require('../config/db');
const { saveEntityTranslations, getGroupedTranslations } = require('../utils/translations');

// ISO (veya benzeri) datetime degerini MySQL DATETIME formatina cevirir
function toMysqlDatetime(value) {
    if (!value) return null;
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString().slice(0, 19).replace('T', ' ');
}

// JSON kolonlar mysql2 tarafindan otomatik parse edilir; hem string hem obje desteklenir
function safeParseJson(value) {
    if (value === null || value === undefined) return null;
    if (typeof value === 'object') return value;
    try { return JSON.parse(value); } catch (e) { return null; }
}

// JSON kolonlari gercege donusturur: yeni veri JSON array, eski veri CSV string olabilir.
// gallery -> string dizi, documents -> {title,url} nesne dizi
function normalizeJsonArray(value, isObjects) {
    if (value === null || value === undefined || value === '') return [];
    let arr = value;
    if (typeof value === 'string') {
        try { arr = JSON.parse(value); } catch (e) { arr = value; }
    }
    if (Array.isArray(arr)) {
        if (isObjects) return arr.filter((x) => x && typeof x === 'object');
        return arr.filter((x) => typeof x === 'string' && x.trim() !== '');
    }
    if (typeof arr === 'string') {
        if (isObjects) {
            try { const p = JSON.parse(arr); if (Array.isArray(p)) return p; } catch (e) {}
            return arr.trim() ? [{ title: arr, url: '' }] : [];
        }
        return arr.split(',').map((s) => s.trim()).filter(Boolean);
    }
    return [];
}

const PAGE_COLUMNS = {
    category_id: null,
    parent_id: null,
    slug: null,
    cover_image: null,
    icon_code: null,
    icon_image: null,
    extra_settings: null,
    source_name: null,
    source_url: null,
    canonical_url: null,
    og_image: null,
    button_url: null,
    video_url: null,
    gallery_images: null,
    documents: null,
    assigned_editor_id: null,
    sort_order: 0,
    show_in_menu: 0,
    show_in_footer: 0,
    is_indexed: 1,
    robots_nofollow: 0
};

function getPublishRow(body) {
    const row = {};
    Object.keys(PAGE_COLUMNS).forEach((key) => {
        if (body[key] !== undefined) row[key] = body[key];
    });
    return row;
}

exports.getPages = async (req, res, next) => {
    try {
        const [rows] = await pool.query(`
            SELECT p.*, c.slug AS category_slug,
                   ct.title, ct.subtitle, ct.short_title, ct.button_label, ct.summary, ct.content,
                   ct.seo_title, ct.seo_description, ct.seo_keywords, ct.og_title, ct.og_description,
                   e.first_name AS editor_first, e.last_name AS editor_last,
                   ap.first_name AS approver_first, ap.last_name AS approver_last
            FROM pages p
            LEFT JOIN categories c ON c.id = p.category_id
            LEFT JOIN content_translations ct
                ON ct.rel_type = 'page'
               AND ct.rel_id = p.id
               AND ct.lang_code = 'tr'
            LEFT JOIN users e ON e.id = p.assigned_editor_id
            LEFT JOIN users ap ON ap.id = p.approved_by
            WHERE p.deleted_at IS NULL
            ORDER BY COALESCE(p.parent_id, 0) ASC, p.sort_order ASC, p.id ASC
        `);

        const translationsMap = await getGroupedTranslations('page');
        const data = rows.map((row) => {
            const { editor_first, editor_last, approver_first, approver_last, ...rest } = row;
            return {
                ...rest,
                gallery_images: normalizeJsonArray(rest.gallery_images, false),
                documents: normalizeJsonArray(rest.documents, true),
                editor_name: editor_first ? `${editor_first} ${editor_last || ''}`.trim() : null,
                approver_name: approver_first ? `${approver_first} ${approver_last || ''}`.trim() : null,
                translations: translationsMap[row.id] || null
            };
        });

        return res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

async function addApprovalLog(pageId, action, userId, note) {
    await pool.query(
        `INSERT INTO page_approval_history (page_id, action, user_id, note) VALUES (?, ?, ?, ?)`,
        [pageId, action, userId || null, note || null]
    );
}

async function findPageApprover() {
    const [rows] = await pool.query(
        `SELECT u.id, u.first_name, u.last_name
         FROM users u
         WHERE u.deleted_at IS NULL AND u.status = 1
           AND EXISTS (SELECT 1 FROM permissions p WHERE p.role_id = u.role_id AND p.can_publish = 1)
         ORDER BY u.id ASC LIMIT 1`
    );
    return rows[0] || null;
}

// Rollere göre onaylama yetkisi olan kullanici bilgileri
exports.getApprovers = async (req, res, next) => {
    try {
        const [rows] = await pool.query(`
            SELECT u.id, u.first_name, u.last_name, u.username, r.name AS role_name
            FROM users u
            LEFT JOIN roles r ON r.id = u.role_id
            WHERE u.deleted_at IS NULL AND u.status = 1
              AND EXISTS (SELECT 1 FROM permissions p WHERE p.role_id = u.role_id AND p.can_publish = 1)
            ORDER BY u.first_name ASC
        `);
        return res.status(200).json({ success: true, data: rows });
    } catch (error) {
        next(error);
    }
};

// Dashboard istatistikleri: sayilar, taslak/yayinda/pending dagilimi, son aktivite, kelime sayilari
exports.getStats = async (req, res, next) => {
    try {
        const [[counts]] = await pool.query(`
            SELECT
              COUNT(*) AS total,
              SUM(status = 1) AS published,
              SUM(status = 0 AND approval_status = 'none') AS drafts,
              SUM(approval_status = 'pending') AS pending,
              SUM(approval_status = 'approved' AND status = 0) AS approved_unpublished,
              SUM(scheduled_for IS NOT NULL AND scheduled_for > NOW()) AS scheduled,
              COALESCE(SUM(view_count), 0) AS views
            FROM pages WHERE deleted_at IS NULL
        `);

        const [byStatus] = await pool.query(`
            SELECT status, approval_status, COUNT(*) AS n
            FROM pages WHERE deleted_at IS NULL
            GROUP BY status, approval_status
        `);

        const [topViewed] = await pool.query(`
            SELECT p.id, p.slug, p.view_count, ct.title
            FROM pages p
            LEFT JOIN content_translations ct
              ON ct.rel_type='page' AND ct.rel_id = p.id AND ct.lang_code='tr'
            WHERE p.deleted_at IS NULL AND p.status = 1
            ORDER BY p.view_count DESC LIMIT 5
        `);

        const [recentActivity] = await pool.query(`
            SELECT h.id, h.page_id, h.action, h.note, h.created_at,
                   u.first_name, u.last_name,
                   ct.title
            FROM page_approval_history h
            LEFT JOIN users u ON u.id = h.user_id
            LEFT JOIN pages p ON p.id = h.page_id
            LEFT JOIN content_translations ct
              ON ct.rel_type='page' AND ct.rel_id = h.page_id AND ct.lang_code='tr'
            ORDER BY h.created_at DESC LIMIT 10
        `);

        const [blocks] = await pool.query(`
            SELECT b.page_id, b.block_type, COUNT(*) AS n
            FROM content_blocks b
            JOIN pages p ON p.id = b.page_id AND p.deleted_at IS NULL
            GROUP BY b.page_id, b.block_type
        `);

        const [urlConflicts] = await pool.query(`
            SELECT p.id, p.slug, ct.title
            FROM pages p
            LEFT JOIN content_translations ct
              ON ct.rel_type='page' AND ct.rel_id = p.id AND ct.lang_code='tr'
            WHERE p.deleted_at IS NULL AND p.slug IS NOT NULL AND p.slug <> ''
              AND p.slug IN (
                SELECT slug FROM pages
                WHERE deleted_at IS NULL AND slug IS NOT NULL AND slug <> ''
                GROUP BY slug HAVING COUNT(*) > 1
              )
            ORDER BY p.slug ASC, p.id ASC
        `);

        const conflictsBySlug = {};
        urlConflicts.forEach((r) => {
            (conflictsBySlug[r.slug] = conflictsBySlug[r.slug] || []).push({
                id: r.id,
                title: r.title || r.slug
            });
        });
        const urlConflictList = Object.keys(conflictsBySlug).map((slug) => ({
            slug,
            pages: conflictsBySlug[slug]
        }));

        const [titleConflicts] = await pool.query(`
            SELECT ct.title, p.id, p.slug
            FROM content_translations ct
            JOIN pages p ON p.id = ct.rel_id
            WHERE ct.rel_type = 'page'
              AND ct.lang_code = 'tr'
              AND p.deleted_at IS NULL
              AND ct.title IS NOT NULL AND TRIM(ct.title) <> ''
              AND ct.title IN (
                SELECT ct2.title
                FROM content_translations ct2
                JOIN pages p2 ON p2.id = ct2.rel_id
                WHERE ct2.rel_type = 'page'
                  AND ct2.lang_code = 'tr'
                  AND p2.deleted_at IS NULL
                  AND ct2.title IS NOT NULL AND TRIM(ct2.title) <> ''
                GROUP BY ct2.title HAVING COUNT(DISTINCT p2.id) > 1
              )
            ORDER BY ct.title ASC, p.id ASC
        `);

        const titleConflictsByTitle = {};
        titleConflicts.forEach((r) => {
            (titleConflictsByTitle[r.title] = titleConflictsByTitle[r.title] || []).push({
                id: r.id,
                slug: r.slug
            });
        });
        const titleConflictList = Object.keys(titleConflictsByTitle).map((title) => ({
            title,
            pages: titleConflictsByTitle[title]
        }));

        const viewData = topViewed.map((r) => ({
            id: r.id, slug: r.slug, title: r.title || r.slug, view_count: r.view_count
        }));

        return res.status(200).json({
            success: true,
            data: {
                counts: {
                    total: Number(counts?.total) || 0,
                    published: Number(counts?.published) || 0,
                    drafts: Number(counts?.drafts) || 0,
                    pending: Number(counts?.pending) || 0,
                    approved_unpublished: Number(counts?.approved_unpublished) || 0,
                    scheduled: Number(counts?.scheduled) || 0,
                    views: Number(counts?.views) || 0
                },
                byStatus,
                topViewed: viewData,
                recentActivity,
                blockDistribution: blocks,
                urlConflicts: urlConflictList,
                titleConflicts: titleConflictList
            }
        });
    } catch (error) {
        next(error);
    }
};

// Tek sayfanin detayi: alanlar + bloklar + onay gecmisi + revizyon sayisi (editorden yukleme icin)
exports.getPageDetails = async (req, res, next) => {
    try {
        const { id } = req.params;
        const [rows] = await pool.query(`
            SELECT p.*, c.slug AS category_slug,
                   ct.title, ct.subtitle, ct.short_title, ct.button_label, ct.summary, ct.content,
                   ct.seo_title, ct.seo_description, ct.seo_keywords, ct.og_title, ct.og_description,
                   e.first_name AS editor_first, e.last_name AS editor_last,
                   ap.first_name AS approver_first, ap.last_name AS approver_last
            FROM pages p
            LEFT JOIN categories c ON c.id = p.category_id
            LEFT JOIN content_translations ct
                ON ct.rel_type='page' AND ct.rel_id = p.id AND ct.lang_code='tr'
            LEFT JOIN users e ON e.id = p.assigned_editor_id
            LEFT JOIN users ap ON ap.id = p.approved_by
            WHERE p.id = ? AND p.deleted_at IS NULL
        `, [id]);
        if (!rows.length) return res.status(404).json({ success: false, message: 'Page not found.' });
        const pageRow = rows[0];

        const [blocks] = await pool.query(
            `SELECT * FROM content_blocks WHERE page_id = ? ORDER BY sort_order ASC, id ASC`, [id]
        );
        const blockData = blocks.map((b) => ({
            id: b.id,
            block_type: b.block_type,
            sort_order: b.sort_order,
            config: safeParseJson(b.config),
            content: safeParseJson(b.content),
            translations: safeParseJson(b.translations)
        }));

        const [history] = await pool.query(`
            SELECT h.*, u.first_name, u.last_name
            FROM page_approval_history h
            LEFT JOIN users u ON u.id = h.user_id
            WHERE h.page_id = ? ORDER BY h.created_at ASC, h.id ASC
        `, [id]);
        const historyData = history.map((h) => ({
            id: h.id, action: h.action, note: h.note, created_at: h.created_at,
            user: h.first_name ? `${h.first_name} ${h.last_name || ''}`.trim() : null
        }));

        const [[revCount]] = await pool.query(
            `SELECT COUNT(*) AS n FROM page_revisions WHERE page_id = ?`, [id]
        );

        const translationsMap = await getGroupedTranslations('page', id);

        return res.status(200).json({
            success: true,
            data: {
                page: {
                    ...(Object.fromEntries(Object.entries(pageRow).filter(([k]) => !['editor_first','editor_last','approver_first','approver_last'].includes(k)))),
                    gallery_images: normalizeJsonArray(pageRow.gallery_images, false),
                    documents: normalizeJsonArray(pageRow.documents, true),
                    editor_name: pageRow.editor_first ? `${pageRow.editor_first} ${pageRow.editor_last || ''}`.trim() : null,
                    approver_name: pageRow.approver_first ? `${pageRow.approver_first} ${pageRow.approver_last || ''}`.trim() : null
                },
                translations: translationsMap[id] || {},
                blocks: blockData,
                history: historyData,
                revision_count: Number(revCount?.n) || 0
            }
        });
    } catch (error) {
        next(error);
    }
};

// Bloklari topluca kaydet (replace + reorder): silinmis bloklar temizlenir
exports.saveBlocks = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { blocks } = req.body || {};
        if (!Array.isArray(blocks)) return res.status(400).json({ success: false, message: 'blocks array required.' });
        await pool.query(`DELETE FROM content_blocks WHERE page_id = ?`, [id]);
        for (let i = 0; i < blocks.length; i++) {
            const b = blocks[i];
            if (!b || !b.block_type) continue;
            await pool.query(
                `INSERT INTO content_blocks (page_id, block_type, sort_order, config, content, translations)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [id, b.block_type, i, b.config ? JSON.stringify(b.config) : null, b.content ? JSON.stringify(b.content) : null, b.translations ? JSON.stringify(b.translations) : null]
            );
        }
        return res.status(200).json({ success: true, message: 'Blocks saved.' });
    } catch (error) {
        next(error);
    }
};

// Sayfa goruntulenme sayisini artir (public taraf icin)
exports.incrementView = async (req, res, next) => {
    try {
        const { id } = req.params;
        await pool.query(`UPDATE pages SET view_count = view_count + 1 WHERE id = ? AND deleted_at IS NULL`, [id]);
        await pool.query(
            `INSERT INTO page_analytics (page_id, view_date, view_count)
             VALUES (?, CURDATE(), 1)
             ON DUPLICATE KEY UPDATE view_count = view_count + 1`,
            [id]
        );
        return res.status(200).json({ success: true });
    } catch (error) {
        next(error);
    }
};

// Oto-kaydet: degisiklik varsa bir revizyon anlik kaydeder (5 dk oncekinden farkli olursa)
exports.autosave = async (req, res, next) => {
    try {
        const { id } = req.params;
        const snapshot = await loadPageSnapshot(id);
        if (!snapshot) return res.status(404).json({ success: false, message: 'Page not found.' });
        const [lastRow] = await pool.query(
            `SELECT snapshot, created_at FROM page_revisions WHERE page_id = ? ORDER BY id DESC LIMIT 1`, [id]
        );
        let changed = true;
        if (lastRow.length) {
            const lastSnap = typeof lastRow[0].snapshot === 'string' ? JSON.parse(lastRow[0].snapshot) : lastRow[0].snapshot;
            const fiveAgo = Date.now() - 5 * 60 * 1000;
            const lastTime = new Date(lastRow[0].created_at).getTime();
            const sameContent = JSON.stringify(lastSnap) === JSON.stringify(snapshot);
            if (sameContent || lastTime > fiveAgo) changed = false;
        }
        let revisionNo = null;
        if (changed) {
            const [maxRow] = await pool.query(`SELECT COALESCE(MAX(revision_no),0) AS m FROM page_revisions WHERE page_id = ?`, [id]);
            revisionNo = maxRow[0].m + 1;
            await pool.query(
                `INSERT INTO page_revisions (page_id, revision_no, snapshot, created_by, note) VALUES (?, ?, ?, ?, 'otomatik')`,
                [id, revisionNo, JSON.stringify(snapshot), req.user?.id || null]
            );
        }
        return res.status(200).json({ success: true, saved: !!revisionNo, revision_no: revisionNo });
    } catch (error) {
        next(error);
    }
};

// Revizyon farkihesaplama (iki revizyon arasi diff) — sadeleştirilmiş alan farklari
exports.revisionDiff = async (req, res, next) => {
    try {
        const { id, revisionId, otherRevisionId } = req.params;
        const [r1] = await pool.query(`SELECT snapshot, revision_no FROM page_revisions WHERE id = ? AND page_id = ?`, [revisionId, id]);
        if (!r1.length) return res.status(404).json({ success: false, message: 'Revision not found.' });
        const snapA = typeof r1[0].snapshot === 'string' ? JSON.parse(r1[0].snapshot) : r1[0].snapshot;
        let snapB = null;
        let bNo = null;
        if (otherRevisionId) {
            const [r2] = await pool.query(`SELECT snapshot, revision_no FROM page_revisions WHERE id = ? AND page_id = ?`, [otherRevisionId, id]);
            if (r2.length) { snapB = typeof r2[0].snapshot === 'string' ? JSON.parse(r2[0].snapshot) : r2[0].snapshot; bNo = r2[0].revision_no; }
        }
        const fields = ['title', 'subtitle', 'short_title', 'button_label', 'summary', 'content', 'seo_title', 'seo_description', 'seo_keywords', 'og_title', 'og_description', 'slug', 'status', 'cover_image', 'canonical_url'];
        const diffs = [];
        for (const f of fields) {
            let va = snapA?.page?.[f];
            if (va === undefined && snapA?.translations?.tr) va = snapA.translations.tr[f];
            let vb = snapB ? (snapB.page?.[f] !== undefined ? snapB.page[f] : (snapB.translations?.tr ? snapB.translations.tr[f] : undefined)) : 'CURRENT';
            if (JSON.stringify(va) !== JSON.stringify(vb)) {
                diffs.push({ field: f, from: va === undefined ? '' : (typeof va === 'object' ? JSON.stringify(va) : String(va)), to: vb === 'CURRENT' ? null : (vb === undefined ? '' : (typeof vb === 'object' ? JSON.stringify(vb) : String(vb))) });
            }
        }
        return res.status(200).json({ success: true, data: { a: r1[0].revision_no, b: bNo, diffs } });
    } catch (error) {
        next(error);
    }
};

exports.getUsersForAssignment = async (req, res, next) => {
    try {
        const [rows] = await pool.query(`
            SELECT id, first_name, last_name, username, role_id
            FROM users
            WHERE deleted_at IS NULL AND status = 1
            ORDER BY first_name ASC
        `);
        return res.status(200).json({ success: true, data: rows });
    } catch (error) {
        next(error);
    }
};

function pickTranslations(body) {
    const tr = {};
    const lang = ['tr', 'en', 'de', 'es', 'fr', 'ru', 'ar', 'pt'];
    lang.forEach((code) => {
        const raw = body[`translation_${code}`];
        if (raw && typeof raw === 'object') tr[code] = raw;
    });
    return tr;
}

exports.createPage = async (req, res, next) => {
    let pageId = null;
    try {
        const body = req.body;
        const slug = (body.slug || '').trim();
        if (!slug) {
            return res.status(400).json({ success: false, message: 'Page slug is required.' });
        }

        const row = getPublishRow(body);
        row.parent_id = body.parent_id || null;
        row.assigned_editor_id = body.assigned_editor_id || null;
        row.sort_order = body.sort_order ?? 0;

        if (row.cover_image === null) row.cover_image = body.cover_image || null;

        if (body.status === 0 || body.status === false) {
            row.published_at = null;
        } else if (body.published_now) {
            row.published_at = new Date();
        } else if (body.published_at) {
            row.published_at = toMysqlDatetime(body.published_at);
        }
        if (body.scheduled_for) row.scheduled_for = toMysqlDatetime(body.scheduled_for);

        const cols = Object.keys(row);
        const [result] = await pool.query(
            `INSERT INTO pages (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
            cols.map((k) => {
                const v = row[k];
                if (typeof v === 'boolean') return v ? 1 : 0;
                if ((k === 'gallery_images' || k === 'documents' || k === 'extra_settings') && v && typeof v === 'object') return JSON.stringify(v);
                return v;
            })
        );
        pageId = result.insertId;

        await pool.query(
            `INSERT INTO content_translations (rel_type, rel_id, lang_code, title, subtitle, short_title, button_label, summary, content, seo_title, seo_description, seo_keywords, og_title, og_description)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               title = VALUES(title), subtitle = VALUES(subtitle), short_title = VALUES(short_title),
               button_label = VALUES(button_label), summary = VALUES(summary), content = VALUES(content),
               seo_title = VALUES(seo_title), seo_description = VALUES(seo_description), seo_keywords = VALUES(seo_keywords),
               og_title = VALUES(og_title), og_description = VALUES(og_description)`,
            ['page', pageId, 'tr', body.title || slug, body.subtitle || null, body.short_title || null,
             body.button_label || null, body.summary || null, body.content || null,
             body.seo_title || null, body.seo_description || null, body.seo_keywords || null,
             body.og_title || null, body.og_description || null]
        );

        await saveEntityTranslations('page', pageId, { ...(body.translations || {}), ...pickTranslations(body) });

        return res.status(201).json({ success: true, message: 'Page created successfully.', data: { id: pageId } });
    } catch (error) {
        next(error);
    }
};

exports.updatePage = async (req, res, next) => {
    try {
        const { id } = req.params;
        const body = req.body;
        const slug = (body.slug || '').trim();
        if (!slug) {
            return res.status(400).json({ success: false, message: 'Page slug is required.' });
        }

        const row = getPublishRow(body);
        row.parent_id = body.parent_id || null;
        row.assigned_editor_id = body.assigned_editor_id || null;
        row.sort_order = body.sort_order ?? 0;

        if (body.status === 0 || body.status === false) {
            row.published_at = null;
        } else if (body.published_now) {
            row.published_at = new Date();
        } else if (body.published_at) {
            row.published_at = toMysqlDatetime(body.published_at);
        }
        if (body.scheduled_for) row.scheduled_for = toMysqlDatetime(body.scheduled_for);

        const setClause = Object.keys(row).map((k) => `${k} = ?`).join(', ');
        await pool.query(
            `UPDATE pages SET ${setClause} WHERE id = ? AND deleted_at IS NULL`,
            [
                ...Object.keys(row).map((k) => {
                    const v = row[k];
                    if (typeof v === 'boolean') return v ? 1 : 0;
                    if ((k === 'gallery_images' || k === 'documents' || k === 'extra_settings') && v && typeof v === 'object') return JSON.stringify(v);
                    return v;
                }),
                id
            ]
        );

        await pool.query(
            `INSERT INTO content_translations (rel_type, rel_id, lang_code, title, subtitle, short_title, button_label, summary, content, seo_title, seo_description, seo_keywords, og_title, og_description)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               title = VALUES(title), subtitle = VALUES(subtitle), short_title = VALUES(short_title),
               button_label = VALUES(button_label), summary = VALUES(summary), content = VALUES(content),
               seo_title = VALUES(seo_title), seo_description = VALUES(seo_description), seo_keywords = VALUES(seo_keywords),
               og_title = VALUES(og_title), og_description = VALUES(og_description)`,
            ['page', id, 'tr', body.title || slug, body.subtitle || null, body.short_title || null,
             body.button_label || null, body.summary || null, body.content || null,
             body.seo_title || null, body.seo_description || null, body.seo_keywords || null,
             body.og_title || null, body.og_description || null]
        );

        await saveEntityTranslations('page', id, { ...(body.translations || {}), ...pickTranslations(body) });

        return res.status(200).json({ success: true, message: 'Page updated successfully.' });
    } catch (error) {
        next(error);
    }
};

exports.deletePage = async (req, res, next) => {
    try {
        const { id } = req.params;
        await pool.query(
            `UPDATE pages SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL`,
            [id]
        );
        return res.status(200).json({ success: true, message: 'Page deleted successfully.' });
    } catch (error) {
        next(error);
    }
};

exports.getDeletedPages = async (req, res, next) => {
    try {
        const [rows] = await pool.query(`
            SELECT p.id, p.slug, p.deleted_at, p.published_at,
                   ct.title
            FROM pages p
            LEFT JOIN content_translations ct
                ON ct.rel_type = 'page'
               AND ct.rel_id = p.id
               AND ct.lang_code = 'tr'
            WHERE p.deleted_at IS NOT NULL
            ORDER BY p.deleted_at DESC
        `);
        return res.status(200).json({ success: true, data: rows });
    } catch (error) {
        next(error);
    }
};

exports.restorePage = async (req, res, next) => {
    try {
        const { id } = req.params;
        await pool.query(
            `UPDATE pages SET deleted_at = NULL WHERE id = ? AND deleted_at IS NOT NULL`,
            [id]
        );
        return res.status(200).json({ success: true, message: 'Page restored successfully.' });
    } catch (error) {
        next(error);
    }
};

exports.purgePage = async (req, res, next) => {
    try {
        const { id } = req.params;
        await pool.query(
            `DELETE FROM page_revisions WHERE page_id = ?`, [id]
        );
        await pool.query(
            `DELETE FROM page_approval_history WHERE page_id = ?`, [id]
        );
        await pool.query(
            `DELETE FROM content_blocks WHERE page_id = ?`, [id]
        );
        await pool.query(
            `DELETE FROM content_translations WHERE rel_type = 'page' AND rel_id = ?`, [id]
        );
        await pool.query(
            `DELETE FROM pages WHERE id = ? AND deleted_at IS NOT NULL`, [id]
        );
        return res.status(200).json({ success: true, message: 'Page purged successfully.' });
    } catch (error) {
        next(error);
    }
};

async function loadPageSnapshot(pageId) {
    const [rows] = await pool.query(`
        SELECT * FROM pages WHERE id = ? AND deleted_at IS NULL
    `, [pageId]);
    if (!rows.length) return null;
    const page = rows[0];
    const translations = await getGroupedTranslations('page', pageId);
    const [trCols] = await pool.query(
        `SELECT lang_code, title, subtitle, short_title, button_label, summary, content,
                seo_title, seo_description, seo_keywords, og_title, og_description
         FROM content_translations WHERE rel_type='page' AND rel_id=?`, [pageId]);
    const cleanTr = {};
    trCols.forEach((r) => { cleanTr[r.lang_code] = r; });
    return {
        page: { ...page, gallery_images: safeParseJson(page.gallery_images), documents: safeParseJson(page.documents) },
        translations: cleanTr,
        perLang: translations
    };
}

exports.saveRevision = async (req, res, next) => {
    try {
        const { id } = req.params;
        const snapshot = await loadPageSnapshot(id);
        if (!snapshot) return res.status(404).json({ success: false, message: 'Page not found.' });

        const [maxRow] = await pool.query(
            `SELECT COALESCE(MAX(revision_no), 0) AS m FROM page_revisions WHERE page_id = ?`, [id]
        );
        const nextNo = maxRow[0].m + 1;
        const createdBy = req.user?.id || null;
        await pool.query(
            `INSERT INTO page_revisions (page_id, revision_no, snapshot, created_by) VALUES (?, ?, ?, ?)`,
            [id, nextNo, JSON.stringify(snapshot), createdBy]
        );
        return res.status(201).json({ success: true, revision_no: nextNo });
    } catch (error) {
        next(error);
    }
};

exports.listRevisions = async (req, res, next) => {
    try {
        const { id } = req.params;
        const [rows] = await pool.query(`
            SELECT r.id, r.page_id, r.revision_no, r.created_at, u.first_name, u.last_name
            FROM page_revisions r
            LEFT JOIN users u ON u.id = r.created_by
            WHERE r.page_id = ?
            ORDER BY r.revision_no DESC
        `, [id]);
        const data = rows.map((r) => ({
            id: r.id,
            revision_no: r.revision_no,
            created_at: r.created_at,
            created_by: r.first_name ? `${r.first_name} ${r.last_name || ''}`.trim() : null
        }));
        return res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

exports.restoreRevision = async (req, res, next) => {
    try {
        const { id, revisionId } = req.params;
        const [rows] = await pool.query(
            `SELECT snapshot FROM page_revisions WHERE id = ? AND page_id = ?`, [revisionId, id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'Revision not found.' });
        const snap = typeof rows[0].snapshot === 'string' ? JSON.parse(rows[0].snapshot) : rows[0].snapshot;

        const page = snap.page || {};
        const updateCols = ['slug', 'cover_image', 'source_name', 'source_url', 'canonical_url', 'og_image',
            'button_url', 'video_url', 'gallery_images', 'documents', 'assigned_editor_id', 'sort_order',
            'show_in_menu', 'show_in_footer', 'is_indexed', 'robots_nofollow', 'status', 'parent_id', 'category_id'];
        const sets = [];
        const vals = [];
        updateCols.forEach((k) => {
            if (page[k] !== undefined) { sets.push(`${k} = ?`); vals.push((k === 'gallery_images' || k === 'documents') && page[k] && typeof page[k] === 'object' ? JSON.stringify(page[k]) : page[k]); }
        });
        if (sets.length) {
            await pool.query(`UPDATE pages SET ${sets.join(', ')} WHERE id = ? AND deleted_at IS NULL`, [...vals, id]);
        }

        for (const [lang, fields] of Object.entries(snap.translations || {})) {
            await saveEntityTranslations('page', id, { [lang]: fields });
        }

        return res.status(200).json({ success: true, message: 'Revision restored.' });
    } catch (error) {
        next(error);
    }
};

exports.copyPage = async (req, res, next) => {
    try {
        const { id } = req.params;
        const snapshot = await loadPageSnapshot(id);
        if (!snapshot) return res.status(404).json({ success: false, message: 'Source page not found.' });

        const src = snapshot.page;
        const baseSlug = (src.slug || 'kopya') + '-kopya';
        const [dup] = await pool.query(`SELECT COUNT(*) AS n FROM pages WHERE slug = ? AND deleted_at IS NULL`, [baseSlug]);
        const slug = dup[0].n > 0 ? `${baseSlug}-${dup[0].n + 1}` : baseSlug;

        const row = {
            category_id: src.category_id,
            parent_id: src.parent_id,
            slug,
            cover_image: src.cover_image,
            source_name: src.source_name,
            source_url: src.source_url,
            canonical_url: null,
            og_image: null,
            button_url: src.button_url,
            video_url: src.video_url,
            gallery_images: src.gallery_images,
            documents: src.documents,
            sort_order: src.sort_order + 1,
            show_in_menu: 0,
            show_in_footer: 0,
            is_indexed: 1,
            robots_nofollow: 0,
            status: 0,
            published_at: null,
            scheduled_for: null
        };
        const cols = Object.keys(row);
        const [result] = await pool.query(
            `INSERT INTO pages (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
            cols.map((k) => (typeof row[k] === 'boolean' ? (row[k] ? 1 : 0) : row[k]))
        );
        const newId = result.insertId;

        for (const [lang, fields] of Object.entries(snapshot.translations || {})) {
            saveEntityTranslations('page', newId, { [lang]: { ...fields, title: `${fields.title || src.slug} (Kopya)` } });
        }

        return res.status(201).json({ success: true, data: { id: newId } });
    } catch (error) {
        next(error);
    }
};

exports.reorderPages = async (req, res, next) => {
    try {
        const { items } = req.body || {};
        if (!Array.isArray(items) || !items.length) {
            return res.status(400).json({ success: false, message: 'Items array is required.' });
        }
        for (const it of items) {
            if (!it.id) continue;
            await pool.query(
                `UPDATE pages SET sort_order = ?, parent_id = ? WHERE id = ? AND deleted_at IS NULL`,
                [Number(it.sort_order) || 0, it.parent_id || null, it.id]
            );
        }
        return res.status(200).json({ success: true });
    } catch (error) {
        next(error);
    }
};

async function canPublish(user) {
    if (!user) return false;
    const [rows] = await pool.query(
        `SELECT p.can_publish FROM permissions p WHERE p.role_id = ? AND p.module = 'content' LIMIT 1`,
        [user.role_id]
    );
    return Boolean(rows.length && rows[0].can_publish);
}

exports.publishPage = async (req, res, next) => {
    try {
        const { id } = req.params;
        await pool.query(`UPDATE pages SET status = 1, published_at = COALESCE(published_at, NOW()), scheduled_for = NULL, approval_status = 'approved', published_by = ? WHERE id = ? AND deleted_at IS NULL`, [req.user?.id || null, id]);
        await addApprovalLog(id, 'publish', req.user?.id, 'Sayfa yayınlandı');
        return res.status(200).json({ success: true, message: 'Page published.' });
    } catch (error) {
        next(error);
    }
};

exports.unpublishPage = async (req, res, next) => {
    try {
        const { id } = req.params;
        await pool.query(`UPDATE pages SET status = 0 WHERE id = ? AND deleted_at IS NULL`, [id]);
        await addApprovalLog(id, 'unpublish', req.user?.id, 'Sayfa yayından alındı');
        return res.status(200).json({ success: true, message: 'Page unpublished.' });
    } catch (error) {
        next(error);
    }
};

exports.submitForApproval = async (req, res, next) => {
    try {
        const { id } = req.params;
        await pool.query(`UPDATE pages SET approval_status = 'pending' WHERE id = ? AND deleted_at IS NULL`, [id]);
        await addApprovalLog(id, 'submit', req.user?.id, 'Onaya gönderildi');
        const approver = await findPageApprover();
        let note = null;
        if (approver) {
            note = `${approver.first_name} ${approver.last_name || ''}`.trim();
        }
        return res.status(200).json({ success: true, message: 'Submitted for approval.', approver: note });
    } catch (error) {
        next(error);
    }
};

exports.approvePage = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!(await canPublish(req.user))) {
            return res.status(403).json({ success: false, message: 'Bu işlem için yayınlama yetkisi gerekli.' });
        }
        await pool.query(
            `UPDATE pages SET approval_status = 'approved', approved_by = ?, approved_at = NOW() WHERE id = ? AND deleted_at IS NULL`,
            [req.user?.id || null, id]
        );
        await addApprovalLog(id, 'approved', req.user?.id, 'Onaylandı');
        return res.status(200).json({ success: true, message: 'Approved.' });
    } catch (error) {
        next(error);
    }
};

exports.rejectPage = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!(await canPublish(req.user))) {
            return res.status(403).json({ success: false, message: 'Bu işlem için yayınlama yetkisi gerekli.' });
        }
        const reason = (req.body && req.body.reason) || '';
        await pool.query(`UPDATE pages SET approval_status = 'none', reject_reason = ? WHERE id = ? AND deleted_at IS NULL`, [reason || null, id]);
        await addApprovalLog(id, 'reject', req.user?.id, reason || 'Reddedildi');
        return res.status(200).json({ success: true, message: 'Rejected.' });
    } catch (error) {
        next(error);
    }
};

exports.clearRejectReason = async (req, res, next) => {
    try {
        const { id } = req.params;
        await pool.query(`UPDATE pages SET reject_reason = NULL WHERE id = ? AND deleted_at IS NULL`, [id]);
        return res.status(200).json({ success: true });
    } catch (error) {
        next(error);
    }
};

exports.bulkAction = async (req, res, next) => {
    try {
        const { ids, action } = req.body || {};
        if (!Array.isArray(ids) || !ids.length) return res.status(400).json({ success: false, message: 'ids required.' });
        if (action === 'delete') {
            await pool.query(`UPDATE pages SET deleted_at = NOW() WHERE id IN (?) AND deleted_at IS NULL`, [ids]);
        } else if (action === 'publish') {
            await pool.query(`UPDATE pages SET status=1, published_at=COALESCE(published_at,NOW()), approval_status='approved' WHERE id IN (?) AND deleted_at IS NULL`, [ids]);
        } else if (action === 'unpublish') {
            await pool.query(`UPDATE pages SET status=0 WHERE id IN (?) AND deleted_at IS NULL`, [ids]);
        } else if (action === 'approve') {
            await pool.query(`UPDATE pages SET approval_status='approved', approved_by=?, approved_at=NOW() WHERE id IN (?) AND deleted_at IS NULL`, [req.user?.id || null, ids]);
        } else if (action === 'draft') {
            await pool.query(`UPDATE pages SET status=0, approval_status='none' WHERE id IN (?) AND deleted_at IS NULL`, [ids]);
        } else {
            return res.status(400).json({ success: false, message: 'Unknown action.' });
        }
        return res.status(200).json({ success: true });
    } catch (error) {
        next(error);
    }
};

// ============================= CUSTOM FIELDS =============================

const CUSTOM_FIELD_TYPES = ['text', 'textarea', 'number', 'date', 'select', 'checkbox', 'color', 'url'];

// Bir sayfanin ozel alanlarini listeler
exports.getCustomFields = async (req, res, next) => {
    try {
        const { id } = req.params;
        const [pages] = await pool.query(`SELECT id FROM pages WHERE id = ? AND deleted_at IS NULL`, [id]);
        if (!pages.length) return res.status(404).json({ success: false, message: 'Page not found.' });
        const [rows] = await pool.query(
            `SELECT id, page_id, field_key, field_label, field_type, field_value, sort_order
             FROM page_custom_fields WHERE page_id = ? ORDER BY sort_order ASC, id ASC`, [id]
        );
        return res.status(200).json({ success: true, data: rows });
    } catch (error) {
        next(error);
    }
};

// Bir sayfanin ozel alanlarini topluca kaydeder (replace + reorder)
exports.saveCustomFields = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { fields } = req.body || {};
        if (!Array.isArray(fields)) return res.status(400).json({ success: false, message: 'fields array required.' });

        const [pages] = await pool.query(`SELECT id FROM pages WHERE id = ? AND deleted_at IS NULL`, [id]);
        if (!pages.length) return res.status(404).json({ success: false, message: 'Page not found.' });

        await pool.query(`DELETE FROM page_custom_fields WHERE page_id = ?`, [id]);
        for (let i = 0; i < fields.length; i++) {
            const f = fields[i];
            if (!f || !f.field_key || !f.field_label) continue;
            const type = CUSTOM_FIELD_TYPES.includes(f.field_type) ? f.field_type : 'text';
            await pool.query(
                `INSERT INTO page_custom_fields (page_id, field_key, field_label, field_type, field_value, sort_order)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [id, String(f.field_key).slice(0, 100), String(f.field_label).slice(0, 160), type, f.field_value != null ? String(f.field_value) : null, Number(f.sort_order) || 0]
            );
        }
        return res.status(200).json({ success: true, message: 'Custom fields saved.' });
    } catch (error) {
        next(error);
    }
};

// ============================= TEMPLATES =============================

// Sayfa sablonlarini listeler
exports.getTemplates = async (req, res, next) => {
    try {
        const [rows] = await pool.query(
            `SELECT id, name, description, blocks, created_at FROM page_templates ORDER BY id DESC`
        );
        const data = rows.map((r) => ({
            id: r.id,
            name: r.name,
            description: r.description,
            blocks: safeParseJson(r.blocks),
            created_at: r.created_at
        }));
        return res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

exports.createTemplate = async (req, res, next) => {
    try {
        const { name, description, blocks } = req.body || {};
        if (!name || !String(name).trim()) return res.status(400).json({ success: false, message: 'Template name required.' });
        const [result] = await pool.query(
            `INSERT INTO page_templates (name, description, blocks) VALUES (?, ?, ?)`,
            [String(name).trim().slice(0, 200), description ? String(description).slice(0, 255) : null, Array.isArray(blocks) ? JSON.stringify(blocks) : null]
        );
        return res.status(201).json({ success: true, data: { id: result.insertId } });
    } catch (error) {
        next(error);
    }
};

exports.updateTemplate = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, description, blocks } = req.body || {};
        const sets = [];
        const vals = [];
        if (name !== undefined) { sets.push('name = ?'); vals.push(String(name).trim().slice(0, 200)); }
        if (description !== undefined) { sets.push('description = ?'); vals.push(description ? String(description).slice(0, 255) : null); }
        if (blocks !== undefined) { sets.push('blocks = ?'); vals.push(Array.isArray(blocks) ? JSON.stringify(blocks) : null); }
        if (!sets.length) return res.status(400).json({ success: false, message: 'Nothing to update.' });
        await pool.query(`UPDATE page_templates SET ${sets.join(', ')} WHERE id = ?`, [...vals, id]);
        return res.status(200).json({ success: true });
    } catch (error) {
        next(error);
    }
};

exports.deleteTemplate = async (req, res, next) => {
    try {
        const { id } = req.params;
        await pool.query(`DELETE FROM page_templates WHERE id = ?`, [id]);
        return res.status(200).json({ success: true, message: 'Template deleted.' });
    } catch (error) {
        next(error);
    }
};

// Bir sablondan sayfa icin blok yapisi uretir (customer: blok id'leri sifirlanir)
exports.buildBlocksFromTemplate = async (req, res, next) => {
    try {
        const { id } = req.params;
        const [rows] = await pool.query(`SELECT blocks FROM page_templates WHERE id = ?`, [id]);
        if (!rows.length) return res.status(404).json({ success: false, message: 'Template not found.' });
        const blocks = safeParseJson(rows[0].blocks) || [];
        const out = blocks.map((b) => ({ ...b, id: undefined }));
        return res.status(200).json({ success: true, data: out });
    } catch (error) {
        next(error);
    }
};

// ============================= ANALYTICS =============================

// Gorselendirme analitigi: gunluk goruntuleme (sayfa bazinda + toplam) belirli aralikta
exports.getPageAnalytics = async (req, res, next) => {
    try {
        const days = Math.min(Number(req.query.days) || 30, 365);
        const since = new Date();
        since.setDate(since.getDate() - (days - 1));
        const sinceDate = since.toISOString().slice(0, 10);

        const [overall] = await pool.query(`
            SELECT view_date, SUM(view_count) AS n
            FROM page_analytics
            WHERE view_date >= ?
            GROUP BY view_date ORDER BY view_date ASC
        `, [sinceDate]);

        const [byPage] = await pool.query(`
            SELECT a.page_id, p.slug, ct.title, SUM(a.view_count) AS n, MAX(a.view_date) AS last_view
            FROM page_analytics a
            LEFT JOIN pages p ON p.id = a.page_id
            LEFT JOIN content_translations ct
              ON ct.rel_type='page' AND ct.rel_id = a.page_id AND ct.lang_code='tr'
            WHERE a.view_date >= ?
            GROUP BY a.page_id, p.slug, ct.title
            ORDER BY n DESC
        `, [sinceDate]);

        const [[totals]] = await pool.query(`
            SELECT COALESCE(SUM(view_count),0) AS total_views,
                   COUNT(DISTINCT view_date) AS active_days,
                   COUNT(DISTINCT page_id) AS active_pages
            FROM page_analytics WHERE view_date >= ?
        `, [sinceDate]);

        const trend = overall.map((r) => ({ date: r.view_date, views: Number(r.n) || 0 }));

        // Gunluk goruntuleme kaydi page_id bazinda
        const pageRows = await pool.query(`
            SELECT page_id, view_date, view_count
            FROM page_analytics
            WHERE view_date >= ?
            ORDER BY view_date ASC, page_id ASC
        `, [sinceDate]);

        return res.status(200).json({
            success: true,
            data: {
                totals: {
                    views: Number(totals?.total_views) || 0,
                    active_days: Number(totals?.active_days) || 0,
                    active_pages: Number(totals?.active_pages) || 0
                },
                trend,
                topPages: byPage.map((r) => ({
                    page_id: r.page_id,
                    slug: r.slug,
                    title: r.title || r.slug,
                    views: Number(r.n) || 0,
                    last_view: r.last_view
                })),
                pageRows: pageRows[0].map((r) => ({
                    page_id: r.page_id,
                    date: r.view_date,
                    views: Number(r.view_count) || 0
                }))
            }
        });
    } catch (error) {
        next(error);
    }
};

// ============================= SCHEDULED PUBLISH =============================

// Zamanlanmis yayinlari calistirir: scheduled_for <= NOW() ve status=0 olan sayfalari yayinlar
exports.executeScheduledPublish = async (req, res, next) => {
    try {
        const [rows] = await pool.query(`
            SELECT id FROM pages
            WHERE deleted_at IS NULL AND status = 0
              AND scheduled_for IS NOT NULL AND scheduled_for <= NOW()
        `);
        let published = 0;
        for (const r of rows) {
            await pool.query(
                `UPDATE pages SET status = 1, approval_status = 'approved',
                   published_at = COALESCE(published_at, scheduled_for), scheduled_for = NULL,
                   published_by = ? WHERE id = ?`,
                [req?.user?.id || null, r.id]
            );
            await addApprovalLog(r.id, 'publish', req?.user?.id || null, 'Zamanlanan yayın otomatik yayınlandı');
            published++;
        }
        return res.status(200).json({ success: true, published });
    } catch (error) {
        next(error);
    }
};

// Sunucu baslangicinda ve periyodik olarak zamanlanmis yayinlari kontrol etmek icin cagrilabilir
exports.runScheduledExecutor = async () => {
    try {
        const [rows] = await pool.query(`
            SELECT id FROM pages
            WHERE deleted_at IS NULL AND status = 0
              AND scheduled_for IS NOT NULL AND scheduled_for <= NOW()
        `);
        let published = 0;
        for (const r of rows) {
            await pool.query(
                `UPDATE pages SET status = 1, approval_status = 'approved',
                   published_at = COALESCE(published_at, scheduled_for), scheduled_for = NULL,
                   published_by = NULL WHERE id = ?`, [r.id]
            );
            published++;
        }
        if (published) console.log(`[scheduler] ${published} scheduled page(s) published.`);
    } catch (err) {
        console.error('[scheduler] error:', err.message);
    }
};
