const pool = require('../config/db');
const { toJsonColumnValue } = require('../utils/translations');

const normalizeType = (value) => (String(value || '').toLowerCase() === 'banner' ? 'banner' : 'slider');

exports.getSliders = async (req, res, next) => {
    try {
        const [rows] = await pool.query(`
            SELECT id, type, title, subtitle, description, web_image, mobile_image, link_url, link_title,
                   sort_order, start_date, end_date, status, translations
            FROM sliders
            WHERE deleted_at IS NULL
            ORDER BY status DESC, sort_order ASC, id ASC
        `);

        return res.status(200).json({
            success: true,
            data: rows
        });
    } catch (error) {
        next(error);
    }
};

exports.createSlider = async (req, res, next) => {
    try {
        const {
            type = 'slider',
            title,
            subtitle = null,
            description = null,
            web_image = null,
            mobile_image = null,
            link_url = null,
            link_title = null,
            start_date = null,
            end_date = null,
            status = 1
        } = req.body;

        if (!title) {
            return res.status(400).json({
                success: false,
                message: 'Slider title is required.'
            });
        }

        const [orderRow] = await pool.query(`SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_order FROM sliders WHERE deleted_at IS NULL`);
        const sortOrder = Number(orderRow[0]?.next_order) || 1;

        const [result] = await pool.query(
            `INSERT INTO sliders (type, title, subtitle, description, web_image, mobile_image, link_url, link_title, sort_order, start_date, end_date, status, translations)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [normalizeType(type), title, subtitle, description, web_image, mobile_image, link_url, link_title, sortOrder, start_date, end_date, status ? 1 : 0, toJsonColumnValue(req.body?.translations, 'slider')]
        );

        return res.status(201).json({
            success: true,
            message: 'Slider created successfully.',
            data: { id: result.insertId }
        });
    } catch (error) {
        next(error);
    }
};

exports.updateSlider = async (req, res, next) => {
    try {
        const { id } = req.params;
        const {
            type = 'slider',
            title,
            subtitle = null,
            description = null,
            web_image = null,
            mobile_image = null,
            link_url = null,
            link_title = null,
            start_date = null,
            end_date = null,
            status = 1
        } = req.body;

        if (!title) {
            return res.status(400).json({
                success: false,
                message: 'Slider title is required.'
            });
        }

        await pool.query(
            `UPDATE sliders
             SET type = ?, title = ?, subtitle = ?, description = ?, web_image = ?, mobile_image = ?, link_url = ?, link_title = ?, start_date = ?, end_date = ?, status = ?, translations = ?
             WHERE id = ? AND deleted_at IS NULL`,
            [normalizeType(type), title, subtitle, description, web_image, mobile_image, link_url, link_title, start_date, end_date, status ? 1 : 0, toJsonColumnValue(req.body?.translations, 'slider'), id]
        );

        return res.status(200).json({
            success: true,
            message: 'Slider updated successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.updateSliderStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const status = Number(req.body?.status) === 0 ? 0 : 1;

        const [existing] = await pool.query(`SELECT id FROM sliders WHERE id = ? AND deleted_at IS NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Slider not found.'
            });
        }

        await pool.query(`UPDATE sliders SET status = ? WHERE id = ?`, [status, id]);

        return res.status(200).json({
            success: true,
            message: 'Slider status updated successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.deleteSlider = async (req, res, next) => {
    try {
        const { id } = req.params;

        const [existing] = await pool.query(`SELECT id FROM sliders WHERE id = ? AND deleted_at IS NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Slider not found.'
            });
        }

        await pool.query(`UPDATE sliders SET deleted_at = NOW() WHERE id = ?`, [id]);

        return res.status(200).json({
            success: true,
            message: 'Slider moved to trash successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.reorderSliders = async (req, res, next) => {
    try {
        const items = Array.isArray(req.body?.items) ? req.body.items : [];

        if (!items.length) {
            return res.status(200).json({ success: true, message: 'No slider items to reorder.' });
        }

        const updates = items
            .map((item) => ({ id: Number(item.id), order_no: Number(item.sort_order ?? item.order_no ?? 0) }))
            .filter((item) => Number.isFinite(item.id));

        for (const item of updates) {
            await pool.query(`UPDATE sliders SET sort_order = ? WHERE id = ?`, [item.order_no, item.id]);
        }

        return res.status(200).json({
            success: true,
            message: 'Sliders reordered successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.getDeletedSliders = async (req, res, next) => {
    try {
        const [rows] = await pool.query(`
            SELECT *
            FROM sliders
            WHERE deleted_at IS NOT NULL
            ORDER BY deleted_at DESC
        `);

        return res.status(200).json({
            success: true,
            data: rows
        });
    } catch (error) {
        next(error);
    }
};

exports.restoreSlider = async (req, res, next) => {
    try {
        const { id } = req.params;

        const [existing] = await pool.query(`SELECT id FROM sliders WHERE id = ? AND deleted_at IS NOT NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Deleted slider not found.'
            });
        }

        await pool.query(`UPDATE sliders SET deleted_at = NULL WHERE id = ?`, [id]);

        return res.status(200).json({
            success: true,
            message: 'Slider restored successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.purgeSlider = async (req, res, next) => {
    try {
        const { id } = req.params;

        const [existing] = await pool.query(`SELECT id FROM sliders WHERE id = ? AND deleted_at IS NOT NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Deleted slider not found.'
            });
        }

        await pool.query(`DELETE FROM sliders WHERE id = ?`, [id]);

        return res.status(200).json({
            success: true,
            message: 'Slider permanently deleted.'
        });
    } catch (error) {
        next(error);
    }
};
