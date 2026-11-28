const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '.env') });

const ACTION_DEFS = {
    dashboard: ['can_view'],
    settings: ['can_view', 'can_edit'],
    pages: ['can_view', 'can_add', 'can_edit', 'can_delete'],
    sliders: ['can_view', 'can_add', 'can_edit', 'can_delete'],
    gallery: ['can_view', 'can_add', 'can_edit', 'can_delete'],
    forms: ['can_view', 'can_add', 'can_edit', 'can_delete'],
    branches: ['can_view', 'can_add', 'can_edit', 'can_delete'],
    departments: ['can_view', 'can_add', 'can_edit', 'can_delete'],
    bankAccounts: ['can_view', 'can_add', 'can_edit', 'can_delete'],
    invoice: ['can_view', 'can_edit'],
    roles: ['can_view', 'can_add', 'can_edit', 'can_delete'],
    systemSettings: ['can_view', 'can_edit'],
    activityLogs: ['can_view'],
    mailSignature: ['can_view', 'can_edit']
};

const MODULES = Object.keys(ACTION_DEFS);

const PRESETS = {
    'Yönetici': ['can_view', 'can_add', 'can_edit', 'can_delete'],
    'İçerik Editörü': ['can_view', 'can_add', 'can_edit'],
    'Katkıda Bulunan': ['can_view', 'can_add'],
    'Yalnız Görüntüle': ['can_view']
};

const ACTIONS = ['can_view', 'can_add', 'can_edit', 'can_delete'];

(async () => {
    const c = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'cork_admin'
    });

    for (const [name, presetActions] of Object.entries(PRESETS)) {
        const [existing] = await c.query('SELECT id FROM roles WHERE name = ?', [name]);
        if (existing.length) {
            console.log(`Rol zaten var, atlanıyor: ${name}`);
            continue;
        }

        const [result] = await c.query('INSERT INTO roles (name, description) VALUES (?, ?)', [name, null]);
        const roleId = result.insertId;
        console.log(`Rol oluşturuldu: ${name} (id=${roleId})`);

        for (const module of MODULES) {
            const applicable = ACTION_DEFS[module] || ACTIONS;
            const values = {};
            for (const action of ACTIONS) values[action] = applicable.includes(action) && presetActions.includes(action) ? 1 : 0;

            await c.query(
                `INSERT INTO permissions
                 (role_id, module, can_view, can_add, can_edit, can_delete)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [roleId, module, values.can_view, values.can_add, values.can_edit, values.can_delete]
            );
        }
    }

    await c.end();
    console.log('Seed tamamlandı.');
    process.exit(0);
})().catch((error) => {
    console.error('Seed hatası:', error.message);
    process.exit(1);
});
