const pool = require('../config/db');

const normalizeSettingsPayload = (settings = []) => {
    if (!Array.isArray(settings)) {
        return [];
    }

    return settings
        .filter((item) => item && item.key_name)
        .map((item) => ({
            key_name: item.key_name,
            key_value: item.key_value === undefined || item.key_value === null ? '' : String(item.key_value),
            group_name: item.group_name || 'general'
        }));
};

exports.getSettings = async (req, res, next) => {
    try {
        const [siteSettings] = await pool.query(`SELECT * FROM site_settings ORDER BY id ASC`);
        const [socialMedia] = await pool.query(`SELECT * FROM social_media ORDER BY sort_order ASC, id ASC`);
        const [formSettings] = await pool.query(`SELECT * FROM form_settings ORDER BY id ASC`);

        return res.status(200).json({
            success: true,
            data: {
                siteSettings,
                socialMedia,
                formSettings
            }
        });
    } catch (error) {
        next(error);
    }
};

exports.updateSettings = async (req, res, next) => {
    try {
        const settings = normalizeSettingsPayload(req.body.settings);

        for (const item of settings) {
            await pool.query(
                `INSERT INTO site_settings (key_name, key_value, group_name)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE key_value = VALUES(key_value), group_name = VALUES(group_name)`,
                [item.key_name, item.key_value, item.group_name]
            );
        }

        return res.status(200).json({
            success: true,
            message: 'Settings updated successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.reorderSocialMedia = async (req, res, next) => {
    try {
        const items = Array.isArray(req.body?.items) ? req.body.items : [];

        if (!items.length) {
            return res.status(200).json({ success: true, message: 'No social media items to reorder.' });
        }

        const updates = items.map((item) => ({
            id: Number(item.id),
            order_no: Number(item.order_no) || 1
        })).filter((item) => Number.isFinite(item.id));

        if (!updates.length) {
            return res.status(400).json({ success: false, message: 'Invalid reorder payload.' });
        }

        for (const item of updates) {
            await pool.query(
                `UPDATE social_media SET sort_order = ? WHERE id = ?`,
                [item.order_no, item.id]
            );
        }

        const [socialMedia] = await pool.query(`SELECT * FROM social_media ORDER BY sort_order ASC, id ASC`);

        return res.status(200).json({
            success: true,
            message: 'Social media order updated successfully.',
            data: socialMedia
        });
    } catch (error) {
        next(error);
    }
};

exports.createSocialMedia = async (req, res, next) => {
    try {
        const { platform, url, sort_order = 0, status = 1 } = req.body;

        const [result] = await pool.query(
            `INSERT INTO social_media (platform, url, sort_order, status) VALUES (?, ?, ?, ?)`,
            [platform, url, sort_order, status]
        );

        return res.status(201).json({
            success: true,
            message: 'Social media link added.',
            data: { id: result.insertId }
        });
    } catch (error) {
        next(error);
    }
};

exports.updateSocialMedia = async (req, res, next) => {
    try {
        const { platform, url, sort_order = 0, status = 1 } = req.body;

        const [result] = await pool.query(
            `UPDATE social_media SET platform = ?, url = ?, sort_order = ?, status = ? WHERE id = ?`,
            [platform, url, sort_order, status, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Social media not found.' });
        }

        return res.status(200).json({
            success: true,
            message: 'Social media updated successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.deleteSocialMedia = async (req, res, next) => {
    try {
        await pool.query(`DELETE FROM social_media WHERE id = ?`, [req.params.id]);

        return res.status(200).json({
            success: true,
            message: 'Social media link deleted.'
        });
    } catch (error) {
        next(error);
    }
};

exports.createFormSetting = async (req, res, next) => {
    try {
        const payload = req.body;

        const [result] = await pool.query(
            `INSERT INTO form_settings (form_name, form_code, to_email, cc, bcc, sender_name, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [payload.form_name, payload.form_code, payload.to_email, payload.cc || null, payload.bcc || null, payload.sender_name || null, payload.status ?? 1]
        );

        return res.status(201).json({
            success: true,
            message: 'Form settings created.',
            data: { id: result.insertId }
        });
    } catch (error) {
        next(error);
    }
};

exports.updateFormSetting = async (req, res, next) => {
    try {
        const payload = req.body;

        const [result] = await pool.query(
            `UPDATE form_settings SET form_name = ?, form_code = ?, to_email = ?, cc = ?, bcc = ?, sender_name = ?, status = ? WHERE id = ?`,
            [payload.form_name, payload.form_code, payload.to_email, payload.cc || null, payload.bcc || null, payload.sender_name || null, payload.status ?? 1, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Form setting not found.' });
        }

        return res.status(200).json({
            success: true,
            message: 'Form settings updated.'
        });
    } catch (error) {
        next(error);
    }
};

exports.deleteFormSetting = async (req, res, next) => {
    try {
        await pool.query(`DELETE FROM form_settings WHERE id = ?`, [req.params.id]);

        return res.status(200).json({
            success: true,
            message: 'Form setting deleted.'
        });
    } catch (error) {
        next(error);
    }
};
