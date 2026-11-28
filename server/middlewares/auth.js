const jwt = require('jsonwebtoken');
const { translations } = require('./i18n');

const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;
    const lang = (req.headers['accept-language'] || 'tr').split(',')[0].split('-')[0].toLowerCase();
    const t = translations[lang] || translations.tr;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: t.auth.missing_token });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretjwtkey');
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ message: t.auth.invalid_token });
    }
};

module.exports = { authMiddleware };
