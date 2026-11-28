const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { toJsonColumnValue } = require('../utils/translations');

const splitContactName = (contactName) => {
    const parts = String(contactName || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return ['-', '-'];
    return [parts[0], parts.length > 1 ? parts.slice(1).join(' ') : '-'];
};

const findUserClash = async (username, email, excludeUserId = null) => {
    const clauses = [];
    const params = [];
    if (username) {
        clauses.push('username = ?');
        params.push(username);
    }
    if (email) {
        clauses.push('email = ?');
        params.push(email);
    }
    if (!clauses.length) return false;

    let sql = `SELECT id FROM users WHERE (${clauses.join(' OR ')}) AND deleted_at IS NULL`;
    if (excludeUserId) {
        sql += ' AND id <> ?';
        params.push(excludeUserId);
    }
    sql += ' LIMIT 1';

    const [rows] = await pool.query(sql, params);
    return rows.length > 0;
};

exports.getBranches = async (req, res, next) => {
    try {
        const [branches] = await pool.query(`
      SELECT *
      FROM branches
      WHERE deleted_at IS NULL
      ORDER BY sort_order ASC, id ASC
    `);

        const [departments] = await pool.query(`
      SELECT d.*,
        (SELECT u.username FROM users u WHERE u.department_id = d.id AND u.deleted_at IS NULL ORDER BY u.id ASC LIMIT 1) AS user_username,
        (SELECT u.role_id FROM users u WHERE u.department_id = d.id AND u.deleted_at IS NULL ORDER BY u.id ASC LIMIT 1) AS user_role_id,
        (SELECT r.name FROM users u LEFT JOIN roles r ON r.id = u.role_id WHERE u.department_id = d.id AND u.deleted_at IS NULL ORDER BY u.id ASC LIMIT 1) AS user_role_name
      FROM departments d
      WHERE d.deleted_at IS NULL
      ORDER BY d.branch_id ASC, d.sort_order ASC, d.id ASC
    `);

        return res.status(200).json({
            success: true,
            data: {
                branches,
                departments
            }
        });
    } catch (error) {
        next(error);
    }
};

exports.createBranch = async (req, res, next) => {
    try {
        const {
            name,
            image,
            email,
            website,
            opening_hours,
            closing_hours,
            phone,
            country,
            city,
            district,
            address,
            map_code,
            status = 1,
            sort_order = 0
        } = req.body;

        const [result] = await pool.query(
            `INSERT INTO branches (name, image, email, website, opening_hours, closing_hours, phone, country, city, district, address, map_code, sort_order, status, translations)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                name,
                image || null,
                email || null,
                website || null,
                opening_hours || null,
                closing_hours || null,
                phone || null,
                country || null,
                city || null,
                district || null,
                address || null,
                map_code || null,
                sort_order,
                status,
                toJsonColumnValue(req.body?.translations, 'branch')
            ]
        );

        return res.status(201).json({
            success: true,
            message: 'Branch created successfully.',
            data: { id: result.insertId }
        });
    } catch (error) {
        next(error);
    }
};

exports.updateBranch = async (req, res, next) => {
    try {
        const { id } = req.params;
        const {
            name,
            image,
            email,
            website,
            opening_hours,
            closing_hours,
            phone,
            country,
            city,
            district,
            address,
            map_code,
            lat,
            lng,
            status = 1,
            sort_order = 0
        } = req.body;

        const [existing] = await pool.query(`SELECT id FROM branches WHERE id = ? AND deleted_at IS NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Branch not found.'
            });
        }

        await pool.query(
            `UPDATE branches SET
        name = ?,
        image = ?,
        email = ?,
        website = ?,
        opening_hours = ?,
        closing_hours = ?,
        phone = ?,
        country = ?,
        city = ?,
        district = ?,
        address = ?,
        map_code = ?,
        lat = ?,
        lng = ?,
        sort_order = ?,
        status = ?,
        translations = ?
      WHERE id = ?`,
            [
                name,
                image || null,
                email || null,
                website || null,
                opening_hours || null,
                closing_hours || null,
                phone || null,
                country || null,
                city || null,
                district || null,
                address || null,
                map_code || null,
                lat || null,
                lng || null,
                sort_order,
                status,
                toJsonColumnValue(req.body?.translations, 'branch'),
                id
            ]
        );

        return res.status(200).json({
            success: true,
            message: 'Branch updated successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.reorderBranches = async (req, res, next) => {
    try {
        const items = Array.isArray(req.body?.items) ? req.body.items : [];

        if (!items.length) {
            return res.status(200).json({ success: true, message: 'No branch items to reorder.' });
        }

        const updates = items
            .map((item) => ({ id: Number(item.id), order_no: Number(item.sort_order ?? item.order_no ?? 0) }))
            .filter((item) => Number.isFinite(item.id));

        for (const item of updates) {
            await pool.query(`UPDATE branches SET sort_order = ? WHERE id = ?`, [item.order_no, item.id]);
        }

        return res.status(200).json({
            success: true,
            message: 'Branches reordered successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.updateBranchStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const status = Number(req.body?.status) === 0 ? 0 : 1;

        const [existing] = await pool.query(`SELECT id FROM branches WHERE id = ? AND deleted_at IS NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Branch not found.'
            });
        }

        await pool.query(`UPDATE branches SET status = ? WHERE id = ?`, [status, id]);

        return res.status(200).json({
            success: true,
            message: 'Branch status updated successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.deleteBranch = async (req, res, next) => {
    try {
        const { id } = req.params;

        const [existing] = await pool.query(`SELECT id FROM branches WHERE id = ? AND deleted_at IS NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Branch not found.'
            });
        }

        await pool.query(`UPDATE branches SET deleted_at = NOW() WHERE id = ?`, [id]);

        return res.status(200).json({
            success: true,
            message: 'Branch deleted successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.getDeletedBranches = async (req, res, next) => {
    try {
        const [branches] = await pool.query(`
            SELECT *
            FROM branches
            WHERE deleted_at IS NOT NULL
            ORDER BY deleted_at DESC
        `);

        return res.status(200).json({
            success: true,
            data: branches
        });
    } catch (error) {
        next(error);
    }
};

exports.restoreBranch = async (req, res, next) => {
    try {
        const { id } = req.params;

        const [result] = await pool.query(
            `UPDATE branches SET deleted_at = NULL WHERE id = ? AND deleted_at IS NOT NULL`,
            [id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: 'Branch not found in trash.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Branch restored successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.purgeBranch = async (req, res, next) => {
    try {
        const { id } = req.params;

        const [result] = await pool.query(
            `DELETE FROM branches WHERE id = ? AND deleted_at IS NOT NULL`,
            [id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: 'Branch not found in trash.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Branch permanently deleted.'
        });
    } catch (error) {
        next(error);
    }
};

exports.createDepartment = async (req, res, next) => {
    try {
        const {
            branch_id,
            name,
            description,
            contact_name,
            contact_email,
            sort_order = 0,
            status = 1,
            username,
            password,
            role_id
        } = req.body;

        let accountData = null;
        if (username || password || role_id) {
            if (!username || !password || !role_id || !contact_email) {
                return res.status(400).json({
                    success: false,
                    message: 'Kullanıcı hesabı için kullanıcı adı, parola, rol ve e-posta alanlarının tümü gereklidir.'
                });
            }
            if (String(password).length < 6) {
                return res.status(400).json({
                    success: false,
                    message: 'Parola en az 6 karakter olmalıdır.'
                });
            }
            if (await findUserClash(username, contact_email)) {
                return res.status(400).json({
                    success: false,
                    message: 'Bu kullanıcı adı veya e-posta zaten kayıtlı.'
                });
            }
            accountData = { username, password, role_id };
        }

        const [maxRow] = await pool.query(`SELECT COALESCE(MAX(sort_order), 0) AS maxOrder FROM departments WHERE deleted_at IS NULL`);
        const nextSortOrder = Number(sort_order) > 0 ? Number(sort_order) : Number(maxRow[0]?.maxOrder || 0) + 1;

        const [result] = await pool.query(
            `INSERT INTO departments (branch_id, name, description, contact_name, contact_email, sort_order, status, translations)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [branch_id, name, description || null, contact_name || null, contact_email || null, nextSortOrder, status, toJsonColumnValue(req.body?.translations, 'department')]
        );

        if (accountData) {
            const [firstName, lastName] = splitContactName(contact_name);
            const passwordHash = await bcrypt.hash(accountData.password, 10);
            await pool.query(
                `INSERT INTO users (role_id, branch_id, department_id, first_name, last_name, username, email, password_hash, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [accountData.role_id, branch_id || null, result.insertId, firstName, lastName, accountData.username, contact_email, passwordHash, 1]
            );
        }

        return res.status(201).json({
            success: true,
            message: 'Department created successfully.',
            data: { id: result.insertId }
        });
    } catch (error) {
        next(error);
    }
};

exports.updateDepartment = async (req, res, next) => {
    try {
        const { id } = req.params;
        const {
            branch_id,
            name,
            description,
            contact_name,
            contact_email,
            sort_order = 0,
            status = 1,
            username,
            password,
            role_id
        } = req.body;

        const [existing] = await pool.query(`SELECT id FROM departments WHERE id = ? AND deleted_at IS NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Department not found.'
            });
        }

        const [linkedUsers] = await pool.query(
            `SELECT id FROM users WHERE department_id = ? AND deleted_at IS NULL ORDER BY id ASC LIMIT 1`,
            [id]
        );
        const linkedUser = linkedUsers[0] || null;

        let accountUpdate = null;
        if (username || password || role_id) {
            if (linkedUser) {
                if (!username || !role_id) {
                    return res.status(400).json({
                        success: false,
                        message: 'Kullanıcı hesabı güncellemek için kullanıcı adı ve rol gereklidir.'
                    });
                }
                if (password && String(password).length < 6) {
                    return res.status(400).json({
                        success: false,
                        message: 'Parola en az 6 karakter olmalıdır.'
                    });
                }
                if (await findUserClash(username, contact_email || null, linkedUser.id)) {
                    return res.status(400).json({
                        success: false,
                        message: 'Bu kullanıcı adı veya e-posta zaten kayıtlı.'
                    });
                }
                accountUpdate = { mode: 'update' };
            } else {
                if (!username || !password || !role_id || !contact_email) {
                    return res.status(400).json({
                        success: false,
                        message: 'Kullanıcı hesabı oluşturmak için kullanıcı adı, parola, rol ve e-posta alanlarının tümü gereklidir.'
                    });
                }
                if (String(password).length < 6) {
                    return res.status(400).json({
                        success: false,
                        message: 'Parola en az 6 karakter olmalıdır.'
                    });
                }
                if (await findUserClash(username, contact_email)) {
                    return res.status(400).json({
                        success: false,
                        message: 'Bu kullanıcı adı veya e-posta zaten kayıtlı.'
                    });
                }
                accountUpdate = { mode: 'create' };
            }
        }

        await pool.query(
            `UPDATE departments SET branch_id = ?, name = ?, description = ?, contact_name = ?, contact_email = ?, sort_order = ?, status = ?, translations = ? WHERE id = ?`,
            [branch_id, name, description || null, contact_name || null, contact_email || null, sort_order, status, toJsonColumnValue(req.body?.translations, 'department'), id]
        );

        if (accountUpdate?.mode === 'update') {
            const sets = ['first_name = ?', 'last_name = ?', 'username = ?', 'role_id = ?', 'branch_id = ?'];
            const params = [...splitContactName(contact_name), username, role_id, branch_id || null];

            if (contact_email) {
                sets.push('email = ?');
                params.push(contact_email);
            }
            if (password) {
                sets.push('password_hash = ?');
                params.push(await bcrypt.hash(password, 10));
            }
            params.push(linkedUser.id);

            await pool.query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, params);
        } else if (accountUpdate?.mode === 'create') {
            const [firstName, lastName] = splitContactName(contact_name);
            const passwordHash = await bcrypt.hash(password, 10);
            await pool.query(
                `INSERT INTO users (role_id, branch_id, department_id, first_name, last_name, username, email, password_hash, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [role_id, branch_id || null, id, firstName, lastName, username, contact_email, passwordHash, 1]
            );
        }

        return res.status(200).json({
            success: true,
            message: 'Department updated successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.deleteDepartment = async (req, res, next) => {
    try {
        const { id } = req.params;

        const [existing] = await pool.query(`SELECT id FROM departments WHERE id = ? AND deleted_at IS NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Department not found.'
            });
        }

        await pool.query(`UPDATE departments SET deleted_at = NOW() WHERE id = ?`, [id]);

        return res.status(200).json({
            success: true,
            message: 'Department deleted successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.reorderDepartments = async (req, res, next) => {
    try {
        const items = Array.isArray(req.body?.items) ? req.body.items : [];

        if (!items.length) {
            return res.status(200).json({ success: true, message: 'No department items to reorder.' });
        }

        const updates = items
            .map((item) => ({ id: Number(item.id), order_no: Number(item.sort_order ?? item.order_no ?? 0) }))
            .filter((item) => Number.isFinite(item.id));

        for (const item of updates) {
            await pool.query(`UPDATE departments SET sort_order = ? WHERE id = ?`, [item.order_no, item.id]);
        }

        return res.status(200).json({
            success: true,
            message: 'Departments reordered successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.updateDepartmentStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const status = Number(req.body?.status) === 0 ? 0 : 1;

        const [existing] = await pool.query(`SELECT id FROM departments WHERE id = ? AND deleted_at IS NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Department not found.'
            });
        }

        await pool.query(`UPDATE departments SET status = ? WHERE id = ?`, [status, id]);

        return res.status(200).json({
            success: true,
            message: 'Department status updated successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.getDeletedDepartments = async (req, res, next) => {
    try {
        const [rows] = await pool.query(`
            SELECT d.*, b.name AS branch_name
            FROM departments d
            LEFT JOIN branches b ON b.id = d.branch_id
            WHERE d.deleted_at IS NOT NULL
            ORDER BY d.deleted_at DESC
        `);

        return res.status(200).json({
            success: true,
            data: rows
        });
    } catch (error) {
        next(error);
    }
};

exports.restoreDepartment = async (req, res, next) => {
    try {
        const { id } = req.params;

        const [existing] = await pool.query(`SELECT id FROM departments WHERE id = ? AND deleted_at IS NOT NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Deleted department not found.'
            });
        }

        await pool.query(`UPDATE departments SET deleted_at = NULL WHERE id = ?`, [id]);

        return res.status(200).json({
            success: true,
            message: 'Department restored successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.purgeDepartment = async (req, res, next) => {
    try {
        const { id } = req.params;

        const [existing] = await pool.query(`SELECT id FROM departments WHERE id = ? AND deleted_at IS NOT NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Deleted department not found.'
            });
        }

        await pool.query(`DELETE FROM departments WHERE id = ?`, [id]);

        return res.status(200).json({
            success: true,
            message: 'Department permanently deleted.'
        });
    } catch (error) {
        next(error);
    }
};
