const db = require('../config/db');

const checkPermission = (moduleName, action) => {
    return async (req, res, next) => {
        try {
            if (!req.user) {
                return res.status(401).json({ success: false, message: 'Authentication required.' });
            }

            const [rows] = await db.query(
                `SELECT * FROM permissions WHERE role_id = ? AND module = ? LIMIT 1`,
                [req.user.role_id, moduleName]
            );

            if (!rows.length) {
                return res.status(403).json({
                    success: false,
                    message: `You do not have access to the ${moduleName} module.`
                });
            }

            const permission = rows[0];
            const allowed = Boolean(permission[action]);

            if (!allowed) {
                return res.status(403).json({
                    success: false,
                    message: `Permission denied for ${action} on ${moduleName}.`
                });
            }

            next();
        } catch (error) {
            return res.status(500).json({
                success: false,
                message: 'Permission check failed.'
            });
        }
    };
};

module.exports = { checkPermission };
