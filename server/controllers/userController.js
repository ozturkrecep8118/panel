const bcrypt = require('bcryptjs');
const pool = require('../config/db');

const mapRolePermissions = (permissions = []) => permissions.reduce((acc, item) => {
    acc[item.module] = {
        can_view: Boolean(item.can_view),
        can_add: Boolean(item.can_add),
        can_edit: Boolean(item.can_edit),
        can_delete: Boolean(item.can_delete),
        can_publish: Boolean(item.can_publish),
        can_sort: Boolean(item.can_sort),
        can_export: Boolean(item.can_export)
    };
    return acc;
}, {});

exports.getRoles = async (req, res, next) => {
    try {
        const [roles] = await pool.query(
            `SELECT r.*, COUNT(u.id) AS user_count
             FROM roles r
             LEFT JOIN users u ON u.role_id = r.id AND u.deleted_at IS NULL
             GROUP BY r.id
             ORDER BY r.id ASC`
        );
        const [permissions] = await pool.query(`SELECT * FROM permissions ORDER BY role_id ASC, module ASC`);

        const mappedRoles = roles.map((role) => ({
            ...role,
            user_count: Number(role.user_count) || 0,
            permissions: permissions.filter((item) => item.role_id === role.id)
        }));

        return res.status(200).json({ success: true, data: mappedRoles });
    } catch (error) {
        next(error);
    }
};

exports.createRole = async (req, res, next) => {
    try {
        const { name, description, permissions = [] } = req.body;
        if (!name) {
            return res.status(400).json({ success: false, message: 'Role name is required.' });
        }

        const [result] = await pool.query(
            `INSERT INTO roles (name, description) VALUES (?, ?)`,
            [name, description || null]
        );

        const roleId = result.insertId;
        for (const permission of permissions) {
            await pool.query(
                `INSERT INTO permissions (role_id, module, can_view, can_add, can_edit, can_delete, can_publish, can_sort, can_export)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                   can_view = VALUES(can_view),
                   can_add = VALUES(can_add),
                   can_edit = VALUES(can_edit),
                   can_delete = VALUES(can_delete),
                   can_publish = VALUES(can_publish),
                   can_sort = VALUES(can_sort),
                   can_export = VALUES(can_export)`,
                [roleId, permission.module, permission.can_view ? 1 : 0, permission.can_add ? 1 : 0, permission.can_edit ? 1 : 0, permission.can_delete ? 1 : 0, permission.can_publish ? 1 : 0, permission.can_sort ? 1 : 0, permission.can_export ? 1 : 0]
            );
        }

        return res.status(201).json({ success: true, message: 'Role created successfully.', data: { id: roleId } });
    } catch (error) {
        next(error);
    }
};

exports.updateRole = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, description, permissions = [] } = req.body;

        const [roleRows] = await pool.query(`SELECT is_system FROM roles WHERE id = ?`, [id]);
        const isSystem = Boolean(roleRows.length && roleRows[0].is_system);

        if (isSystem && permissions.length && !permissions.some((permission) => Boolean(permission.can_view))) {
            return res.status(400).json({
                success: false,
                message: 'Sistem rolünün tüm yetkileri kapatılamaz.'
            });
        }

        await pool.query(`UPDATE roles SET name = ?, description = ? WHERE id = ?`, [name, description || null, id]);

        for (const permission of permissions) {
            await pool.query(
                `INSERT INTO permissions (role_id, module, can_view, can_add, can_edit, can_delete, can_publish, can_sort, can_export)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                   can_view = VALUES(can_view),
                   can_add = VALUES(can_add),
                   can_edit = VALUES(can_edit),
                   can_delete = VALUES(can_delete),
                   can_publish = VALUES(can_publish),
                   can_sort = VALUES(can_sort),
                   can_export = VALUES(can_export)`,
                [id, permission.module, permission.can_view ? 1 : 0, permission.can_add ? 1 : 0, permission.can_edit ? 1 : 0, permission.can_delete ? 1 : 0, permission.can_publish ? 1 : 0, permission.can_sort ? 1 : 0, permission.can_export ? 1 : 0]
            );
        }

        return res.status(200).json({ success: true, message: 'Role updated successfully.' });
    } catch (error) {
        next(error);
    }
};

exports.deleteRole = async (req, res, next) => {
    try {
        const [roleRows] = await pool.query(`SELECT is_system FROM roles WHERE id = ?`, [req.params.id]);
        if (roleRows.length && roleRows[0].is_system) {
            return res.status(400).json({ success: false, message: 'Sistem rolleri silinemez.' });
        }
        await pool.query(`DELETE FROM roles WHERE id = ?`, [req.params.id]);
        return res.status(200).json({ success: true, message: 'Role deleted successfully.' });
    } catch (error) {
        next(error);
    }
};

exports.getUsers = async (req, res, next) => {
    try {
        const [rows] = await pool.query(`
            SELECT u.*, r.name AS role_name, b.name AS branch_name, d.name AS department_name
            FROM users u
            LEFT JOIN roles r ON r.id = u.role_id
            LEFT JOIN branches b ON b.id = u.branch_id
            LEFT JOIN departments d ON d.id = u.department_id
            WHERE u.deleted_at IS NULL
            ORDER BY u.id ASC
        `);

        return res.status(200).json({ success: true, data: rows });
    } catch (error) {
        next(error);
    }
};

exports.createUser = async (req, res, next) => {
    try {
        const { first_name, last_name, username, email, phone, password, role_id, branch_id, department_id, status = 1 } = req.body;

        if (!first_name || !last_name || !username || !email || !password) {
            return res.status(400).json({ success: false, message: 'Required fields are missing.' });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const [result] = await pool.query(
            `INSERT INTO users (role_id, branch_id, department_id, first_name, last_name, username, email, phone, password_hash, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [role_id || null, branch_id || null, department_id || null, first_name, last_name, username, email, phone || null, passwordHash, status ? 1 : 0]
        );

        return res.status(201).json({ success: true, message: 'User created successfully.', data: { id: result.insertId } });
    } catch (error) {
        next(error);
    }
};

exports.updateUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { first_name, last_name, username, email, phone, role_id, branch_id, department_id, status = 1 } = req.body;

        await pool.query(
            `UPDATE users
             SET role_id = ?, branch_id = ?, department_id = ?, first_name = ?, last_name = ?, username = ?, email = ?, phone = ?, status = ?
             WHERE id = ? AND deleted_at IS NULL`,
            [role_id || null, branch_id || null, department_id || null, first_name, last_name, username, email, phone || null, status ? 1 : 0, id]
        );

        return res.status(200).json({ success: true, message: 'User updated successfully.' });
    } catch (error) {
        next(error);
    }
};

exports.resetUserPassword = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { password } = req.body;

        if (!password) {
            return res.status(400).json({ success: false, message: 'Password is required.' });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        await pool.query(`UPDATE users SET password_hash = ? WHERE id = ?`, [passwordHash, id]);

        return res.status(200).json({ success: true, message: 'Password reset successfully.' });
    } catch (error) {
        next(error);
    }
};

exports.deleteUser = async (req, res, next) => {
    try {
        await pool.query(`UPDATE users SET deleted_at = NOW() WHERE id = ?`, [req.params.id]);
        return res.status(200).json({ success: true, message: 'User deleted successfully.' });
    } catch (error) {
        next(error);
    }
};

exports.getPermissionMatrix = async (req, res, next) => {
    try {
        const [roles] = await pool.query(`SELECT * FROM roles ORDER BY id ASC`);
        const [permissions] = await pool.query(`SELECT * FROM permissions ORDER BY role_id ASC, module ASC`);

        const fallbackModules = ['dashboard', 'pages', 'settings', 'content', 'media', 'sliders', 'gallery', 'forms', 'messages', 'branches', 'departments', 'bankAccounts', 'invoice', 'users', 'roles', 'systemSettings', 'activityLogs', 'mailSignature', 'emlak', 'projects', 'partners', 'faqs', 'blogs', 'team', 'cookiePolicy', 'googleTranslate', 'instagramFeed', 'facebookFeed'];
        const modules = [...new Set([...permissions.map((permission) => permission.module), ...fallbackModules])];

        const data = roles.map((role) => {
            const perms = modules.map((module) => {
                const item = permissions.find((permission) => permission.role_id === role.id && permission.module === module) || {
                    can_view: false,
                    can_add: false,
                    can_edit: false,
                    can_delete: false,
                    can_publish: false,
                    can_sort: false,
                    can_export: false
                };

                return {
                    module,
                    ...item
                };
            });

            return { ...role, permissions: perms };
        });

        return res.status(200).json({ success: true, data, modules });
    } catch (error) {
        next(error);
    }
};
