const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { optimizeImageFile } = require('../utils/imageOptimizer');

const uploadDir = process.env.UPLOAD_PATH || './uploads';

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        const ext = path.extname(file.originalname);
        cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
    }
});

const upload = multer({
    storage,
    limits: {
        fileSize: 15 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
        const allowedDocumentTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

        if (allowedImageTypes.includes(file.mimetype) || allowedDocumentTypes.includes(file.mimetype)) {
            cb(null, true);
            return;
        }

        cb(new Error('Unsupported file type.'));
    }
});

const optimizeImageMiddleware = async (req, res, next) => {
    try {
        if (!req.file || !req.file.mimetype.startsWith('image/')) {
            return next();
        }

        const optimizedTarget = path.join(uploadDir, `optimized-${Date.now()}-${req.file.filename}`);
        const result = await optimizeImageFile(req.file, optimizedTarget);
        req.file = result;
        next();
    } catch (error) {
        next(error);
    }
};

module.exports = { upload, optimizeImageMiddleware };
