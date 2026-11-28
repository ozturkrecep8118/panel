const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const optimizeImageFile = async (filePath, outputPath) => {
    const mimeType = filePath.mimetype || '';
    const isImage = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(mimeType);
    if (!isImage) {
        return filePath;
    }

    const image = sharp(filePath.path);
    const metadata = await image.metadata();
    const targetWidth = metadata.width && metadata.width > 1800 ? 1800 : metadata.width || 1200;
    const targetHeight = metadata.height && metadata.height > 1800 ? 1800 : metadata.height || 900;

    const extension = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
    const finalOutputPath = outputPath.replace(/\.[^/.]+$/, `.${extension}`);

    if (extension === 'png') {
        await image.resize({ width: targetWidth, height: targetHeight, fit: 'inside', withoutEnlargement: true }).png({ quality: 80 }).toFile(finalOutputPath);
    } else if (extension === 'webp') {
        await image.resize({ width: targetWidth, height: targetHeight, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(finalOutputPath);
    } else {
        await image.resize({ width: targetWidth, height: targetHeight, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 80, mozjpeg: true }).toFile(finalOutputPath);
    }

    fs.unlinkSync(filePath.path);

    return {
        ...filePath,
        path: finalOutputPath,
        filename: path.basename(finalOutputPath),
        size: fs.statSync(finalOutputPath).size,
    };
};

module.exports = { optimizeImageFile };
