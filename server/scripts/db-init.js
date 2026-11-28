const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

const runMigration = async () => {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        multipleStatements: true
    });

    const sqlFile = path.join(__dirname, '..', 'config', 'schema.sql');
    const sql = fs.readFileSync(sqlFile, 'utf8');

    await connection.query(sql);
    console.log('Database initialized successfully from schema.sql');

    await connection.end();
};

runMigration().catch((error) => {
    console.error('Database initialization failed:', error.message);
    process.exit(1);
});
