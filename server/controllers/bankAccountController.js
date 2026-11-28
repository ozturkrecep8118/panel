const pool = require('../config/db');

exports.getBankAccounts = async (req, res, next) => {
    try {
        const [accounts] = await pool.query(`
            SELECT *
            FROM bank_accounts
            WHERE deleted_at IS NULL
            ORDER BY sort_order ASC, id ASC
        `);

        return res.status(200).json({
            success: true,
            data: accounts
        });
    } catch (error) {
        next(error);
    }
};

exports.createBankAccount = async (req, res, next) => {
    try {
        const {
            bank_name,
            branch_name,
            account_holder,
            account_number,
            iban,
            swift,
            currency = 'TRY',
            description,
            sort_order = 0,
            status = 1
        } = req.body;

        if (!bank_name || !account_holder || !account_number) {
            return res.status(400).json({
                success: false,
                message: 'Bank name, account holder and account number are required.'
            });
        }

        const [result] = await pool.query(
            `INSERT INTO bank_accounts (bank_name, branch_name, account_holder, account_number, iban, swift, currency, description, sort_order, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                bank_name,
                branch_name || null,
                account_holder,
                account_number,
                iban || null,
                swift || null,
                currency || 'TRY',
                description || null,
                sort_order,
                status
            ]
        );

        return res.status(201).json({
            success: true,
            message: 'Bank account created successfully.',
            data: { id: result.insertId }
        });
    } catch (error) {
        next(error);
    }
};

exports.updateBankAccount = async (req, res, next) => {
    try {
        const { id } = req.params;
        const {
            bank_name,
            branch_name,
            account_holder,
            account_number,
            iban,
            swift,
            currency,
            description,
            sort_order,
            status
        } = req.body;

        const [existing] = await pool.query(`SELECT id FROM bank_accounts WHERE id = ? AND deleted_at IS NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Bank account not found.'
            });
        }

        await pool.query(
            `UPDATE bank_accounts SET
        bank_name = ?,
        branch_name = ?,
        account_holder = ?,
        account_number = ?,
        iban = ?,
        swift = ?,
        currency = ?,
        description = ?,
        sort_order = ?,
        status = ?
      WHERE id = ?`,
            [
                bank_name,
                branch_name || null,
                account_holder,
                account_number,
                iban || null,
                swift || null,
                currency || 'TRY',
                description || null,
                sort_order ?? 0,
                status ?? 1,
                id
            ]
        );

        return res.status(200).json({
            success: true,
            message: 'Bank account updated successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.reorderBankAccounts = async (req, res, next) => {
    try {
        const items = Array.isArray(req.body?.items) ? req.body.items : [];

        if (!items.length) {
            return res.status(200).json({ success: true, message: 'No bank account items to reorder.' });
        }

        const updates = items
            .map((item) => ({ id: Number(item.id), order_no: Number(item.sort_order ?? item.order_no ?? 0) }))
            .filter((item) => Number.isFinite(item.id));

        for (const item of updates) {
            await pool.query(`UPDATE bank_accounts SET sort_order = ? WHERE id = ?`, [item.order_no, item.id]);
        }

        return res.status(200).json({
            success: true,
            message: 'Bank accounts reordered successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.updateBankAccountStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const status = Number(req.body?.status) === 0 ? 0 : 1;

        const [existing] = await pool.query(`SELECT id FROM bank_accounts WHERE id = ?`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Bank account not found.'
            });
        }

        await pool.query(`UPDATE bank_accounts SET status = ? WHERE id = ?`, [status, id]);

        return res.status(200).json({
            success: true,
            message: 'Bank account status updated successfully.'
        });
    } catch (error) {
        next(error);
    }
};
exports.deleteBankAccount = async (req, res, next) => {
    try {
        const { id } = req.params;

        const [existing] = await pool.query(`SELECT id FROM bank_accounts WHERE id = ? AND deleted_at IS NULL`, [id]);

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: 'Bank account not found.'
            });
        }

        await pool.query(`UPDATE bank_accounts SET deleted_at = NOW() WHERE id = ?`, [id]);

        return res.status(200).json({
            success: true,
            message: 'Bank account moved to trash successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.getDeletedBankAccounts = async (req, res, next) => {
    try {
        const [accounts] = await pool.query(`
            SELECT *
            FROM bank_accounts
            WHERE deleted_at IS NOT NULL
            ORDER BY deleted_at DESC
        `);

        return res.status(200).json({
            success: true,
            data: accounts
        });
    } catch (error) {
        next(error);
    }
};

exports.restoreBankAccount = async (req, res, next) => {
    try {
        const { id } = req.params;

        const [result] = await pool.query(
            `UPDATE bank_accounts SET deleted_at = NULL WHERE id = ? AND deleted_at IS NOT NULL`,
            [id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: 'Bank account not found in trash.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Bank account restored successfully.'
        });
    } catch (error) {
        next(error);
    }
};

exports.purgeBankAccount = async (req, res, next) => {
    try {
        const { id } = req.params;

        const [result] = await pool.query(
            `DELETE FROM bank_accounts WHERE id = ? AND deleted_at IS NOT NULL`,
            [id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: 'Bank account not found in trash.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Bank account permanently deleted.'
        });
    } catch (error) {
        next(error);
    }
};
