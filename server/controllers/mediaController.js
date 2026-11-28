const pool = require('../config/db');

exports.getMediaLibrary = async (req, res, next) => {
    try {
        const [rows] = await pool.query(`
            SELECT m.*, u.username AS uploaded_by_name
            FROM media_library m
            LEFT JOIN users u ON u.id = m.uploaded_by
            ORDER BY m.id DESC
        `);

        return res.status(200).json({
            success: true,
            data: rows
        });
    } catch (error) {
        next(error);
    }
};

exports.uploadMedia = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No file uploaded.'
            });
        }

        const filePath = `/uploads/${req.file.filename}`;
        const { alt_text = '', folder = 'general' } = req.body;

        const [result] = await pool.query(
            `INSERT INTO media_library (filename, original_name, file_type, file_size, uploaded_by, alt_text, folder)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [req.file.filename, req.file.originalname, req.file.mimetype, req.file.size, req.user?.id || null, alt_text, folder]
        );

        return res.status(201).json({
            success: true,
            message: 'File uploaded successfully.',
            data: {
                id: result.insertId,
                filename: req.file.filename,
                original_name: req.file.originalname,
                file_type: req.file.mimetype,
                file_size: req.file.size,
                url: filePath,
                alt_text,
                folder
            }
        });
    } catch (error) {
        next(error);
    }
};

exports.deleteMedia = async (req, res, next) => {
    try {
        const { id } = req.params;

        await pool.query(`DELETE FROM media_library WHERE id = ?`, [id]);

        return res.status(200).json({
            success: true,
            message: 'Media item deleted successfully.'
        });
    } catch (error) {
        next(error);
    }
};
