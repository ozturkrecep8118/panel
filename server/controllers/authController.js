const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { logActivity, getClientIp } = require('../middlewares/logMiddleware');

const buildPermissionMap = (permissions = []) => {
    return permissions.reduce((acc, permission) => {
        acc[permission.module] = {
            can_view: Boolean(permission.can_view),
            can_add: Boolean(permission.can_add),
            can_edit: Boolean(permission.can_edit),
            can_delete: Boolean(permission.can_delete),
            can_publish: Boolean(permission.can_publish),
            can_sort: Boolean(permission.can_sort),
            can_export: Boolean(permission.can_export)
        };

        return acc;
    }, {});
};

const getUserWithPermissions = async (userId) => {
    const [userRows] = await pool.query(
        `SELECT u.*, r.name AS role_name, r.description AS role_description
     FROM users u
     LEFT JOIN roles r ON r.id = u.role_id
     WHERE u.id = ? AND u.deleted_at IS NULL AND u.status = 1`,
        [userId]
    );

    if (!userRows.length) {
        return null;
    }

    const user = userRows[0];

    const [permissionRows] = await pool.query(
        `SELECT * FROM permissions WHERE role_id = ?`,
        [user.role_id]
    );

    const permissions = buildPermissionMap(permissionRows);

    return {
        ...user,
        role: {
            id: user.role_id,
            name: user.role_name,
            description: user.role_description
        },
        permissions
    };
};

const generateToken = (user) => {
    return jwt.sign(
        {
            id: user.id,
            username: user.username,
            email: user.email,
            role_id: user.role_id,
            role_name: user.role_name,
            permissions: user.permissions
        },
        process.env.JWT_SECRET || 'supersecretjwtkey',
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
};

exports.login = async (req, res, next) => {
    try {
        const { username, email, password } = req.body;
        const loginValue = username || email;

        if (!loginValue || !password) {
            return res.status(400).json({
                success: false,
                message: 'Username/email and password are required.'
            });
        }

        const [userRows] = await pool.query(
            `SELECT u.*, r.name AS role_name, r.description AS role_description
       FROM users u
       LEFT JOIN roles r ON r.id = u.role_id
       WHERE (u.username = ? OR u.email = ?) AND u.deleted_at IS NULL AND u.status = 1`,
            [loginValue, loginValue]
        );

        if (!userRows.length) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials.'
            });
        }

        const user = userRows[0];
        const isValidPassword = await bcrypt.compare(password, user.password_hash);

        if (!isValidPassword) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials.'
            });
        }

        const [permissionRows] = await pool.query(
            `SELECT * FROM permissions WHERE role_id = ?`,
            [user.role_id]
        );

        const permissions = buildPermissionMap(permissionRows);
        const userWithPermissions = {
            ...user,
            role: {
                id: user.role_id,
                name: user.role_name,
                description: user.role_description
            },
            permissions
        };

        const token = generateToken(userWithPermissions);

        await logActivity({
            userId: user.id,
            action: 'login',
            module: 'auth',
            recordId: user.id,
            ipAddress: getClientIp(req),
            details: `${user.username} kullanıcısı giriş yaptı.`
        });

        return res.status(200).json({
            success: true,
            message: 'Login successful.',
            token,
            user: {
                id: user.id,
                first_name: user.first_name,
                last_name: user.last_name,
                username: user.username,
                email: user.email,
                role: userWithPermissions.role,
                permissions: userWithPermissions.permissions,
                avatar: user.avatar,
                status: user.status
            }
        });
    } catch (error) {
        next(error);
    }
};

exports.getMe = async (req, res, next) => {
    try {
        const currentUser = await getUserWithPermissions(req.user.id);

        if (!currentUser) {
            return res.status(404).json({
                success: false,
                message: 'User not found.'
            });
        }

        return res.status(200).json({
            success: true,
            user: {
                id: currentUser.id,
                first_name: currentUser.first_name,
                last_name: currentUser.last_name,
                username: currentUser.username,
                email: currentUser.email,
                phone: currentUser.phone,
                avatar: currentUser.avatar,
                status: currentUser.status,
                role: {
                    id: currentUser.role_id,
                    name: currentUser.role_name,
                    description: currentUser.role_description
                },
                permissions: currentUser.permissions
            }
        });
    } catch (error) {
        next(error);
    }
};

exports.logout = async (req, res) => {
    try {
        await logActivity({
            userId: req.user?.id || null,
            action: 'logout',
            module: 'auth',
            recordId: req.user?.id || null,
            ipAddress: getClientIp(req),
            details: 'Kullanıcı çıkış yaptı.'
        });

        return res.status(200).json({
            success: true,
            message: 'Logged out successfully.'
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Logout failed.'
        });
    }
};
