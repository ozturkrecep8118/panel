const mysql = require('mysql2/promise');

(async () => {
    const c = await mysql.createConnection({ host: 'localhost', port: 3306, user: 'root', password: 'Admin1234!', database: 'cork_admin' });

    console.log('Adding is_system column...');
    await c.query(
        `ALTER TABLE roles ADD COLUMN is_system TINYINT(1) NOT NULL DEFAULT 0 AFTER name`
    );
    console.log('Marking Super Admin as system role...');
    await c.query(`UPDATE roles SET is_system = 1 WHERE name = 'Super Admin'`);

    const [r] = await c.query('SELECT id, name, is_system FROM roles ORDER BY id');
    console.log(JSON.stringify(r));

    await c.end();
    console.log('Migration done.');
})();