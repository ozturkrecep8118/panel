const pool = require('../config/db');

exports.getDashboardSummary = async (req, res, next) => {
    try {
        const [summaryRows] = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM pages WHERE deleted_at IS NULL) AS pages_count,
        (SELECT COUNT(*) FROM branches WHERE deleted_at IS NULL AND status = 1) AS branches_count,
        (SELECT COUNT(*) FROM contact_messages WHERE is_read = 0) AS unread_messages_count,
        (SELECT COUNT(*) FROM users WHERE deleted_at IS NULL) AS users_count,
        (SELECT COUNT(*) FROM newsletter WHERE status = 1) AS subscribers_count,
        (SELECT COUNT(*) FROM media_library) AS media_count,
        (SELECT COUNT(*) FROM sliders WHERE deleted_at IS NULL AND status = 1) AS slider_count,
        (SELECT COUNT(*) FROM gallery_photos WHERE deleted_at IS NULL AND status = 1) AS gallery_count,
        (SELECT COUNT(*) FROM contact_messages) AS total_messages_count,
        (SELECT COUNT(*) FROM contact_messages WHERE is_read = 0 AND is_archived = 0) AS inbox_count,
        (SELECT COUNT(*) FROM contact_messages WHERE is_archived = 1) AS archived_messages_count,
        (SELECT COUNT(*) FROM contact_messages WHERE DATE(created_at) = CURDATE()) AS messages_today,
        (SELECT COUNT(*) FROM users WHERE deleted_at IS NULL AND status = 1) AS active_users_count,
        (SELECT COUNT(*) FROM activity_logs) AS total_activities,
        (SELECT COUNT(*) FROM activity_logs WHERE DATE(created_at) = CURDATE()) AS activities_today,
        (SELECT COUNT(*) FROM languages WHERE status = 1) AS languages_count,
        (SELECT COUNT(*) FROM departments WHERE deleted_at IS NULL AND status = 1) AS departments_count,
        (SELECT COUNT(*) FROM bank_accounts WHERE deleted_at IS NULL AND status = 1) AS bank_accounts_count,
        (SELECT COUNT(*) FROM categories WHERE deleted_at IS NULL AND status = 1) AS categories_count,
        (SELECT COUNT(*) FROM form_settings WHERE status = 1) AS form_count
    `);

        const [activityRows] = await pool.query(`
      SELECT a.*, u.username, u.first_name, u.last_name
      FROM activity_logs a
      LEFT JOIN users u ON u.id = a.user_id
      ORDER BY a.created_at DESC
      LIMIT 10
    `);

        const [usersByRole] = await pool.query(`
      SELECT r.name AS role_name, COUNT(u.id) AS count
      FROM users u
      JOIN roles r ON r.id = u.role_id
      WHERE u.deleted_at IS NULL
      GROUP BY r.id, r.name
      ORDER BY count DESC
    `);

        const [messagesByWeek] = await pool.query(`
      SELECT
        DAYNAME(created_at) AS day_label,
        WEEKDAY(created_at) + 1 AS day_index,
        COUNT(*) AS count
      FROM contact_messages
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
      GROUP BY DAYNAME(created_at), WEEKDAY(created_at) + 1
      ORDER BY day_index
    `);

        const [messagesByMonth] = await pool.query(`
      SELECT
        DATE_FORMAT(created_at, '%Y-%m') AS month_key,
        DATE_FORMAT(created_at, '%b') AS month_label,
        COUNT(*) AS count
      FROM contact_messages
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 5 MONTH)
      GROUP BY DATE_FORMAT(created_at, '%Y-%m'), DATE_FORMAT(created_at, '%b')
      ORDER BY month_key
    `);

        const [activitiesByModule] = await pool.query(`
      SELECT module, COUNT(*) AS count
      FROM activity_logs
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
      GROUP BY module
      ORDER BY count DESC
      LIMIT 8
    `);

        const [messagesByType] = await pool.query(`
      SELECT form_type, COUNT(*) AS count
      FROM contact_messages
      GROUP BY form_type
      ORDER BY count DESC
      LIMIT 8
    `);

        const [recentMessages] = await pool.query(`
      SELECT id, form_type, full_name, email, subject, is_read, is_archived, created_at
      FROM contact_messages
      ORDER BY created_at DESC
      LIMIT 6
    `);

        return res.status(200).json({
            success: true,
            data: {
                summary: summaryRows[0] || {},
                recentActivities: activityRows || [],
                usersByRole: usersByRole || [],
                messagesByWeek: messagesByWeek || [],
                messagesByMonth: messagesByMonth || [],
                activitiesByModule: activitiesByModule || [],
                messagesByType: messagesByType || [],
                recentMessages: recentMessages || []
            }
        });
    } catch (error) {
        next(error);
    }
};
