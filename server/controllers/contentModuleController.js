const pool = require('../config/db');

// Modül anahtarı -> tablo eşlemesi. Sadece bilinen anahtarlar kabul edilir
// (route param'ından gelen değer whitelist'ten geçirilerek SQL injection engellenir).
const MODULES = {
    emlak: 'emlak',
    projects: 'projects',
    partners: 'partners',
    faqs: 'faqs',
    blogs: 'blogs',
    team: 'team'
};

const toJson = (value, fallback = null) => {
    if (value === undefined || value === null) return fallback;
    if (typeof value === 'string') {
        try {
            return JSON.stringify(JSON.parse(value));
        } catch (e) {
            return fallback;
        }
    }
    try {
        return JSON.stringify(value);
    } catch (e) {
        return fallback;
    }
};

const normalizeExtra = (value) => {
    if (value === undefined || value === null) return '{}';
    let obj = value;
    if (typeof value === 'string') {
        try {
            obj = JSON.parse(value);
        } catch (e) {
            obj = {};
        }
    }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) obj = {};
    return JSON.stringify(obj);
};

exports.getModuleList = async (req, res, next) => {
    try {
        const { module } = req.params;
        const table = MODULES[module];
        if (!table) {
            return res.status(404).json({ success: false, message: 'Modül bulunamadı.' });
        }

        const [rows] = await pool.query(
            `SELECT id, title, image, active, sort_order, translations, extra, created_at
             FROM ${table}
             WHERE deleted_at IS NULL
             ORDER BY active DESC, sort_order ASC, id ASC`
        );

        return res.status(200).json({ success: true, data: rows });
    } catch (error) {
        next(error);
    }
};

exports.getModuleTrash = async (req, res, next) => {
    try {
        const { module } = req.params;
        const table = MODULES[module];
        if (!table) {
            return res.status(404).json({ success: false, message: 'Modül bulunamadı.' });
        }

        const [rows] = await pool.query(
            `SELECT id, title, image, active, sort_order, translations, extra, deleted_at
             FROM ${table}
             WHERE deleted_at IS NOT NULL
             ORDER BY deleted_at DESC`
        );

        return res.status(200).json({ success: true, data: rows });
    } catch (error) {
        next(error);
    }
};

exports.createModuleItem = async (req, res, next) => {
    try {
        const { module } = req.params;
        const table = MODULES[module];
        if (!table) {
            return res.status(404).json({ success: false, message: 'Modül bulunamadı.' });
        }

        const { title, image = null, active = 1, translations, extra } = req.body;

        if (!title || !String(title).trim()) {
            return res.status(400).json({ success: false, message: 'Başlık zorunludur.' });
        }

        const [orderRow] = await pool.query(
            `SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_order FROM ${table} WHERE deleted_at IS NULL`
        );
        const sortOrder = Number(orderRow[0]?.next_order) || 1;

        const [result] = await pool.query(
            `INSERT INTO ${table} (title, image, active, sort_order, translations, extra)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                String(title).trim(),
                image || null,
                active ? 1 : 0,
                sortOrder,
                toJson(translations),
                normalizeExtra(extra)
            ]
        );

        return res.status(201).json({
            success: true,
            message: 'Kayıt oluşturuldu.',
            data: { id: result.insertId }
        });
    } catch (error) {
        next(error);
    }
};

exports.updateModuleItem = async (req, res, next) => {
    try {
        const { module, id } = req.params;
        const table = MODULES[module];
        if (!table) {
            return res.status(404).json({ success: false, message: 'Modül bulunamadı.' });
        }

        const { title, image = null, active = 1, translations, extra } = req.body;

        if (!title || !String(title).trim()) {
            return res.status(400).json({ success: false, message: 'Başlık zorunludur.' });
        }

        const [existing] = await pool.query(
            `SELECT id FROM ${table} WHERE id = ? AND deleted_at IS NULL`,
            [id]
        );
        if (!existing.length) {
            return res.status(404).json({ success: false, message: 'Kayıt bulunamadı.' });
        }

        await pool.query(
            `UPDATE ${table}
             SET title = ?, image = ?, active = ?, translations = ?, extra = ?
             WHERE id = ?`,
            [
                String(title).trim(),
                image || null,
                active ? 1 : 0,
                toJson(translations),
                normalizeExtra(extra),
                id
            ]
        );

        return res.status(200).json({ success: true, message: 'Kayıt güncellendi.' });
    } catch (error) {
        next(error);
    }
};

exports.updateModuleStatus = async (req, res, next) => {
    try {
        const { module, id } = req.params;
        const table = MODULES[module];
        if (!table) {
            return res.status(404).json({ success: false, message: 'Modül bulunamadı.' });
        }

        const status = Number(req.body?.active ?? req.body?.status) === 0 ? 0 : 1;

        const [existing] = await pool.query(
            `SELECT id FROM ${table} WHERE id = ? AND deleted_at IS NULL`,
            [id]
        );
        if (!existing.length) {
            return res.status(404).json({ success: false, message: 'Kayıt bulunamadı.' });
        }

        await pool.query(`UPDATE ${table} SET active = ? WHERE id = ?`, [status, id]);

        return res.status(200).json({ success: true, message: 'Durum güncellendi.' });
    } catch (error) {
        next(error);
    }
};

exports.reorderModuleItems = async (req, res, next) => {
    try {
        const { module } = req.params;
        const table = MODULES[module];
        if (!table) {
            return res.status(404).json({ success: false, message: 'Modül bulunamadı.' });
        }

        const items = Array.isArray(req.body?.items) ? req.body.items : [];
        if (!items.length) {
            return res.status(200).json({ success: true, message: 'Sıralanacak kayıt yok.' });
        }

        const updates = items
            .map((item) => ({ id: Number(item.id), order_no: Number(item.sort_order ?? item.order_no ?? 0) }))
            .filter((item) => Number.isFinite(item.id));

        if (!updates.length) {
            return res.status(400).json({ success: false, message: 'Geçersiz sıralama verisi.' });
        }

        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            const caseClauses = updates.map((u) => `WHEN id = ${u.id} THEN ${u.order_no}`).join(' ');
            const ids = updates.map((u) => u.id);
            const placeholders = ids.map(() => '?').join(',');

            await connection.query(
                `UPDATE ${table} SET sort_order = CASE ${caseClauses} END WHERE id IN (${placeholders})`,
                ids
            );

            await connection.commit();
        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }

        return res.status(200).json({ success: true, message: 'Sıralama güncellendi.' });
    } catch (error) {
        next(error);
    }
};

exports.deleteModuleItem = async (req, res, next) => {
    try {
        const { module, id } = req.params;
        const table = MODULES[module];
        if (!table) {
            return res.status(404).json({ success: false, message: 'Modül bulunamadı.' });
        }

        const [existing] = await pool.query(
            `SELECT id FROM ${table} WHERE id = ? AND deleted_at IS NULL`,
            [id]
        );
        if (!existing.length) {
            return res.status(404).json({ success: false, message: 'Kayıt bulunamadı.' });
        }

        await pool.query(`UPDATE ${table} SET deleted_at = NOW() WHERE id = ?`, [id]);

        return res.status(200).json({ success: true, message: 'Kayıt çöp kutusuna taşındı.' });
    } catch (error) {
        next(error);
    }
};

exports.restoreModuleItem = async (req, res, next) => {
    try {
        const { module, id } = req.params;
        const table = MODULES[module];
        if (!table) {
            return res.status(404).json({ success: false, message: 'Modül bulunamadı.' });
        }

        const [existing] = await pool.query(
            `SELECT id FROM ${table} WHERE id = ? AND deleted_at IS NOT NULL`,
            [id]
        );
        if (!existing.length) {
            return res.status(404).json({ success: false, message: 'Silinmiş kayıt bulunamadı.' });
        }

        await pool.query(`UPDATE ${table} SET deleted_at = NULL WHERE id = ?`, [id]);

        return res.status(200).json({ success: true, message: 'Kayıt geri yüklendi.' });
    } catch (error) {
        next(error);
    }
};

exports.purgeModuleItem = async (req, res, next) => {
    try {
        const { module, id } = req.params;
        const table = MODULES[module];
        if (!table) {
            return res.status(404).json({ success: false, message: 'Modül bulunamadı.' });
        }

        const [existing] = await pool.query(
            `SELECT id FROM ${table} WHERE id = ? AND deleted_at IS NOT NULL`,
            [id]
        );
        if (!existing.length) {
            return res.status(404).json({ success: false, message: 'Silinmiş kayıt bulunamadı.' });
        }

        await pool.query(`DELETE FROM ${table} WHERE id = ?`, [id]);

        return res.status(200).json({ success: true, message: 'Kayıt kalıcı olarak silindi.' });
    } catch (error) {
        next(error);
    }
};

exports.exportModuleItems = async (req, res, next) => {
    try {
        const { module } = req.params;
        const table = MODULES[module];
        if (!table) {
            return res.status(404).json({ success: false, message: 'Modül bulunamadı.' });
        }

        const format = req.query.format || 'json';
        const [rows] = await pool.query(
            `SELECT id, title, image, active, sort_order, translations, extra, created_at, updated_at
             FROM ${table}
             WHERE deleted_at IS NULL
             ORDER BY sort_order ASC, id ASC`
        );

        if (format === 'csv') {
            if (!rows.length) {
                return res.status(200).json({ success: true, data: '' });
            }
            const headers = ['id', 'title', 'active', 'sort_order', 'created_at'];
            const allExtraKeys = new Set();
            const allTransKeys = new Set();
            rows.forEach((row) => {
                const extra = typeof row.extra === 'string' ? JSON.parse(row.extra || '{}') : (row.extra || {});
                Object.keys(extra).forEach((k) => allExtraKeys.add(k));
                const trans = typeof row.translations === 'string' ? JSON.parse(row.translations || '{}') : (row.translations || {});
                Object.keys(trans).forEach((lang) => {
                    Object.keys(trans[lang] || {}).forEach((k) => allTransKeys.add(`${lang}_${k}`));
                });
            });
            const allHeaders = [...headers, ...allExtraKeys, ...allTransKeys];
            const csvRows = [allHeaders.join(',')];
            rows.forEach((row) => {
                const extra = typeof row.extra === 'string' ? JSON.parse(row.extra || '{}') : (row.extra || {});
                const trans = typeof row.translations === 'string' ? JSON.parse(row.translations || '{}') : (row.translations || {});
                const values = allHeaders.map((h) => {
                    let val = row[h] ?? extra[h] ?? '';
                    if (typeof val === 'string') val = val.replace(/"/g, '""');
                    return `"${val}"`;
                });
                csvRows.push(values.join(','));
            });
            res.setHeader('Content-Type', 'text/csv; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${module}_export.csv"`);
            return res.status(200).send(csvRows.join('\n'));
        }

        return res.status(200).json({ success: true, data: rows });
    } catch (error) {
        next(error);
    }
};

exports.bulkUpdateStatus = async (req, res, next) => {
    try {
        const { module } = req.params;
        const table = MODULES[module];
        if (!table) {
            return res.status(404).json({ success: false, message: 'Modül bulunamadı.' });
        }

        const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Number.isFinite) : [];
        const status = Number(req.body?.active ?? req.body?.status) === 0 ? 0 : 1;

        if (!ids.length) {
            return res.status(400).json({ success: false, message: 'Geçersiz veri.' });
        }

        const placeholders = ids.map(() => '?').join(',');
        await pool.query(
            `UPDATE ${table} SET active = ? WHERE id IN (${placeholders}) AND deleted_at IS NULL`,
            [status, ...ids]
        );

        return res.status(200).json({ success: true, message: `${ids.length} kaydın durumu güncellendi.` });
    } catch (error) {
        next(error);
    }
};

exports.bulkDelete = async (req, res, next) => {
    try {
        const { module } = req.params;
        const table = MODULES[module];
        if (!table) {
            return res.status(404).json({ success: false, message: 'Modül bulunamadı.' });
        }

        const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Number.isFinite) : [];
        if (!ids.length) {
            return res.status(400).json({ success: false, message: 'Geçersiz veri.' });
        }

        const placeholders = ids.map(() => '?').join(',');
        await pool.query(
            `UPDATE ${table} SET deleted_at = NOW() WHERE id IN (${placeholders}) AND deleted_at IS NULL`,
            ids
        );

        return res.status(200).json({ success: true, message: `${ids.length} kayıt çöp kutusuna taşındı.` });
    } catch (error) {
        next(error);
    }
};
