const pool = require('../config/db');

exports.getContactMessages = async (req, res, next) => {
    try {
        const [rows] = await pool.query(`
            SELECT *
            FROM contact_messages
            ORDER BY created_at DESC
        `);

        return res.status(200).json({ success: true, data: rows });
    } catch (error) {
        next(error);
    }
};

exports.getContactMessageById = async (req, res, next) => {
    try {
        const [rows] = await pool.query(`SELECT * FROM contact_messages WHERE id = ?`, [req.params.id]);

        if (!rows.length) {
            return res.status(404).json({ success: false, message: 'Message not found.' });
        }

        await pool.query(`UPDATE contact_messages SET is_read = 1 WHERE id = ?`, [req.params.id]);

        return res.status(200).json({ success: true, data: rows[0] });
    } catch (error) {
        next(error);
    }
};

exports.markMessageRead = async (req, res, next) => {
    try {
        await pool.query(`UPDATE contact_messages SET is_read = 1 WHERE id = ?`, [req.params.id]);
        return res.status(200).json({ success: true, message: 'Message marked as read.' });
    } catch (error) {
        next(error);
    }
};

exports.deleteMessage = async (req, res, next) => {
    try {
        await pool.query(`DELETE FROM contact_messages WHERE id = ?`, [req.params.id]);
        return res.status(200).json({ success: true, message: 'Message deleted.' });
    } catch (error) {
        next(error);
    }
};

exports.getHrApplications = async (req, res, next) => {
    try {
        const { position } = req.query;
        const where = position ? `WHERE position LIKE ?` : '';
        const params = position ? [`%${position}%`] : [];

        const [rows] = await pool.query(
            `SELECT h.*, b.name AS branch_name, d.name AS department_name
             FROM hr_applications h
             LEFT JOIN branches b ON b.id = h.branch_id
             LEFT JOIN departments d ON d.id = h.department_id
             ${where}
             ORDER BY h.created_at DESC`,
            params
        );

        return res.status(200).json({ success: true, data: rows });
    } catch (error) {
        next(error);
    }
};

exports.getNewsletterSubscribers = async (req, res, next) => {
    try {
        const [rows] = await pool.query(`
            SELECT *
            FROM newsletter
            ORDER BY created_at DESC
        `);

        return res.status(200).json({ success: true, data: rows });
    } catch (error) {
        next(error);
    }
};
