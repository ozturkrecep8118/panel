const mysql = require('mysql2/promise');
require('dotenv').config();

const NEW_ENUM = ['category', 'page', 'slider', 'gallery_photo', 'department', 'branch'];
const JSON_COLUMN_TABLES = ['sliders', 'gallery_photos', 'departments', 'branches'];

(async () => {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'cork_admin',
        multipleStatements: true
    });

    try {
        await connection.query(
            `ALTER TABLE content_translations MODIFY rel_type ENUM('${NEW_ENUM.join("','")}') NOT NULL`
        );
        console.log('content_translations.rel_type enum guncellendi.');

        for (const table of JSON_COLUMN_TABLES) {
            const [columns] = await connection.query(
                `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
                 WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = 'translations'`,
                [process.env.DB_NAME || 'cork_admin', table]
            );

            if (columns.length) {
                console.log(`${table}.translations zaten mevcut, atlandi.`);
                continue;
            }

            await connection.query(
                `ALTER TABLE ?? ADD COLUMN translations JSON NULL`,
                [table]
            );
            console.log(`${table}.translations kolonu eklendi.`);
        }

        console.log('Migration tamamlandi.');
    } finally {
        await connection.end();
    }
})().catch((error) => {
    console.error('Migration hatasi:', error.message);
    process.exit(1);
});
