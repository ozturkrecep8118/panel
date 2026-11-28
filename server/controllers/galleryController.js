const pool = require('../config/db');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { optimizeImageFile } = require('../utils/imageOptimizer');
const { toJsonColumnValue } = require('../utils/translations');

exports.getGalleryPhotos = async (req, res, next) => {
    try {
        const [rows] = await pool.query(`
            SELECT *
            FROM gallery_photos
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

exports.createGalleryPhotos = async (req, res, next) => {
    try {
        const files = Array.isArray(req.files) ? req.files : [];

        if (!files.length) {
            return res.status(400).json({
                success: false,
                message: 'No photos provided.'
            });
        }

        const uploadDir = process.env.UPLOAD_PATH || './uploads';
        const [orderRow] = await pool.query(`SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM gallery_photos WHERE deleted_at IS NULL`);
        let order = Number(orderRow[0]?.max_order) || 0;

        const storedFiles = await Promise.all(files.map(async (file) => {
            if (!(file.mimetype && file.mimetype.startsWith('image/'))) {
                return file;
            }

            try {
                return await optimizeImageFile(file, path.join(uploadDir, `optimized-${Date.now()}-${file.filename}`));
            } catch (optimizeError) {
                console.error('Gallery image optimization failed:', optimizeError);
                return file;
            }
        }));

        for (const stored of storedFiles) {
            order += 1;
            await pool.query(
                `INSERT INTO gallery_photos (image, sort_order) VALUES (?, ?)`,
                [`/uploads/${stored.filename}`, order]
            );
        }

        return res.status(201).json({
            success: true,
            message: 'Photos uploaded successfully.',
            data: { count: files.length }
        });
    } catch (error) {
        next(error);
    }
};

exports.getGalleryPhoto = async (req, res, next) => {
    try {
        const { id } = req.params;

        const [rows] = await pool.query(
            `SELECT * FROM gallery_photos WHERE id = ? AND deleted_at IS NULL`,
            [id]
        );

        if (!rows.length) {
            return res.status(404).json({
                success: false,
                message: 'Photo not found.'
            });
        }

        return res.status(200).json({
            success: true,
            data: rows[0]
        });
    } catch (error) {
        next(error);
    }
};

exports.updateGalleryPhoto = async (req, res, next) => {
    try {
        const { id } = req.params;
        const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
        const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';

        if (title.length > 255) {
            return res.status(400).json({
                success: false,
                message: 'Title must be 255 characters or less.'
            });
        }

        const [existing] = await pool.query(`SELECT id FROM gallery_photos WHERE id = ? AND deleted_at IS NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Photo not found.'
            });
        }

        await pool.query(
            `UPDATE gallery_photos SET title = ?, description = ?, translations = ? WHERE id = ?`,
            [title || null, description || null, toJsonColumnValue(req.body?.translations, 'gallery_photo'), id]
        );

        const [updated] = await pool.query(`SELECT * FROM gallery_photos WHERE id = ?`, [id]);

        return res.status(200).json({
            success: true,
            message: 'Photo updated successfully.',
            data: updated[0]
        });
    } catch (error) {
        next(error);
    }
};

exports.updateGalleryPhotoStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const status = Number(req.body?.status) === 0 ? 0 : 1;

        const [existing] = await pool.query(`SELECT id FROM gallery_photos WHERE id = ? AND deleted_at IS NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Photo not found.'
            });
        }

        await pool.query(`UPDATE gallery_photos SET status = ? WHERE id = ?`, [status, id]);

        return res.status(200).json({
            success: true,
            message: 'Photo status updated successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.rotateGalleryPhoto = async (req, res, next) => {
    try {
        const { id } = req.params;
        const rawAngle = Number(req.body?.angle);
        const angle = [90, 180, 270].includes(rawAngle) ? rawAngle : 90;

        const [rows] = await pool.query(`SELECT * FROM gallery_photos WHERE id = ? AND deleted_at IS NULL`, [id]);

        if (!rows.length) {
            return res.status(404).json({
                success: false,
                message: 'Photo not found.'
            });
        }

        const photo = rows[0];
        const uploadDir = path.resolve(__dirname, '..', process.env.UPLOAD_PATH || './uploads');
        const filePath = path.join(uploadDir, path.basename(photo.image));

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                success: false,
                message: 'Photo file not found on server.'
            });
        }

        const buffer = await fs.promises.readFile(filePath);
        const tempPath = `${filePath}.rotating`;
        await sharp(buffer).rotate(angle).toFile(tempPath);
        fs.renameSync(tempPath, filePath);

        return res.status(200).json({
            success: true,
            message: 'Photo rotated successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.transformGalleryPhoto = async (req, res, next) => {
    try {
        const { id } = req.params;
        const action = req.body?.action;

        if (!['resize', 'crop'].includes(action)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid transform action.'
            });
        }

        const [rows] = await pool.query(`SELECT * FROM gallery_photos WHERE id = ? AND deleted_at IS NULL`, [id]);

        if (!rows.length) {
            return res.status(404).json({
                success: false,
                message: 'Photo not found.'
            });
        }

        const photo = rows[0];
        const uploadDir = path.resolve(__dirname, '..', process.env.UPLOAD_PATH || './uploads');
        const filePath = path.join(uploadDir, path.basename(photo.image));

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                success: false,
                message: 'Photo file not found on server.'
            });
        }

        const buffer = await fs.promises.readFile(filePath);
        const meta = await sharp(buffer).metadata();
        let pipeline;

        if (action === 'resize') {
            const width = Math.round(Number(req.body.width));
            const rawHeight = req.body.height;
            const hasHeight = !(rawHeight === undefined || rawHeight === null || rawHeight === '');
            const height = hasHeight ? Math.round(Number(rawHeight)) : null;
            const invalid = (value, min, max) => !Number.isFinite(value) || value < min || value > max;

            if (invalid(width, 16, 12000) || (hasHeight && invalid(height, 16, 12000))) {
                return res.status(400).json({
                    success: false,
                    message: 'Dimensions must be between 16 and 12000 pixels.'
                });
            }

            pipeline = sharp(buffer).rotate();

            if (hasHeight) {
                pipeline = pipeline.resize({ width, height, fit: 'fill' });
            } else {
                pipeline = pipeline.resize({ width, withoutEnlargement: true });
            }
        } else {
            const toPx = (value, total, offset, min = 1) => Math.max(
                min,
                Math.min(total, Math.round((total * Number(value ?? 0)) / 100))
            );

            const left = Math.max(0, Math.min(meta.width - 1, Math.round((meta.width * Number(req.body.left ?? 0)) / 100)));
            const top = Math.max(0, Math.min(meta.height - 1, Math.round((meta.height * Number(req.body.top ?? 0)) / 100)));
            const width = toPx(req.body.width, meta.width - left, left);
            const height = toPx(req.body.height, meta.height - top, top);

            pipeline = sharp(buffer).extract({ left, top, width, height });
        }

        const tempPath = `${filePath}.transforming`;
        await pipeline.toFile(tempPath);
        fs.renameSync(tempPath, filePath);

        return res.status(200).json({
            success: true,
            message: 'Photo transformed successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.deleteGalleryPhoto = async (req, res, next) => {
    try {
        const { id } = req.params;

        const [existing] = await pool.query(`SELECT id FROM gallery_photos WHERE id = ? AND deleted_at IS NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Photo not found.'
            });
        }

        await pool.query(`UPDATE gallery_photos SET deleted_at = NOW() WHERE id = ?`, [id]);

        return res.status(200).json({
            success: true,
            message: 'Photo moved to trash successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.reorderGalleryPhotos = async (req, res, next) => {
    try {
        const items = Array.isArray(req.body?.items) ? req.body.items : [];

        if (!items.length) {
            return res.status(200).json({ success: true, message: 'No photos to reorder.' });
        }

        const updates = items
            .map((item) => ({ id: Number(item.id), order_no: Number(item.sort_order ?? item.order_no ?? 0) }))
            .filter((item) => Number.isFinite(item.id));

        for (const item of updates) {
            await pool.query(`UPDATE gallery_photos SET sort_order = ? WHERE id = ?`, [item.order_no, item.id]);
        }

        return res.status(200).json({
            success: true,
            message: 'Gallery reordered successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.getDeletedGalleryPhotos = async (req, res, next) => {
    try {
        const [rows] = await pool.query(`
            SELECT *
            FROM gallery_photos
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

exports.restoreGalleryPhoto = async (req, res, next) => {
    try {
        const { id } = req.params;

        const [existing] = await pool.query(`SELECT id FROM gallery_photos WHERE id = ? AND deleted_at IS NOT NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Deleted photo not found.'
            });
        }

        const [orderRow] = await pool.query(
            `SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM gallery_photos WHERE deleted_at IS NULL`
        );
        const nextOrder = (Number(orderRow[0]?.max_order) || 0) + 1;

        await pool.query(
            `UPDATE gallery_photos SET deleted_at = NULL, sort_order = ? WHERE id = ?`,
            [nextOrder, id]
        );

        return res.status(200).json({
            success: true,
            message: 'Photo restored successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.purgeGalleryPhoto = async (req, res, next) => {
    try {
        const { id } = req.params;

        const [existing] = await pool.query(`SELECT id FROM gallery_photos WHERE id = ? AND deleted_at IS NOT NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Deleted photo not found.'
            });
        }

        await pool.query(`DELETE FROM gallery_photos WHERE id = ?`, [id]);

        return res.status(200).json({
            success: true,
            message: 'Photo permanently deleted.'
        });
    } catch (error) {
        next(error);
    }
};
