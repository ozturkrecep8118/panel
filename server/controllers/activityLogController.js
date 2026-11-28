const pool = require('../config/db');
const { translateLegacyDetails } = require('../middlewares/logMiddleware');

const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 200;

exports.getActivityLogs = async (req, res, next) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(req.query.limit) || DEFAULT_PAGE_SIZE));
        const offset = (page - 1) * limit;

        const q = String(req.query.q || '').trim();
        const username = String(req.query.username || '').trim();
        const ip = String(req.query.ip || '').trim();
        const action = String(req.query.action || '').trim();
        const module = String(req.query.module || '').trim();
        const startDate = String(req.query.start_date || '').trim();
        const endDate = String(req.query.end_date || '').trim();

        const conditions = [];
        const params = [];

        if (q) {
            const like = `%${q}%`;
            conditions.push('(u.username LIKE ? OR a.action LIKE ? OR a.module LIKE ? OR a.details LIKE ? OR a.ip_address LIKE ?)');
            params.push(like, like, like, like, like);
        }
        if (username) {
            conditions.push('u.username LIKE ?');
            params.push(`%${username}%`);
        }
        if (ip) {
            conditions.push('a.ip_address LIKE ?');
            params.push(`%${ip}%`);
        }
        if (action) {
            conditions.push('a.action LIKE ?');
            params.push(`%${action}%`);
        }
        if (module) {
            conditions.push('a.module LIKE ?');
            params.push(`%${module}%`);
        }
        if (/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
            conditions.push('a.created_at >= ?');
            params.push(`${startDate} 00:00:00`);
        }
        if (/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
            conditions.push('a.created_at <= ?');
            params.push(`${endDate} 23:59:59`);
        }

        const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

        const [countRows] = await pool.query(
            `SELECT COUNT(*) AS total
       FROM activity_logs a
       LEFT JOIN users u ON u.id = a.user_id
       ${whereSql}`,
            params
        );
        const total = Number(countRows[0]?.total || 0);

        const [rows] = await pool.query(
            `SELECT a.id, a.user_id, u.username, a.action, a.module, a.record_id,
              a.ip_address, a.details, a.old_values, a.new_values, a.created_at
       FROM activity_logs a
       LEFT JOIN users u ON u.id = a.user_id
       ${whereSql}
       ORDER BY a.created_at DESC, a.id DESC
       LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );

        return res.status(200).json({
            success: true,
            data: {
                logs: rows.map((row) => ({ ...row, details: translateLegacyDetails(row.details) })),
                pagination: {
                    page,
                    limit,
                    total,
                    total_pages: Math.max(1, Math.ceil(total / limit))
                }
            }
        });
    } catch (error) {
        next(error);
    }
};
