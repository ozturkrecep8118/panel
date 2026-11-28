const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '.env') });

const routes = require('./routes');
const { errorHandler } = require('./middlewares/errorHandler');
const { rateLimiter } = require('./middlewares/rateLimiter');
const { securityMiddleware } = require('./middlewares/security');
const { i18nMiddleware } = require('./middlewares/i18n');

const app = express();

securityMiddleware(app);

const allowedOrigins = (process.env.CLIENT_URL || '').split(',').map((origin) => origin.trim()).filter(Boolean);
app.use(cors({
    origin(origin, callback) {
        const isDevLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || '');
        if (!origin || isDevLocal || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(null, false);
    },
    credentials: true
}));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(i18nMiddleware);

app.use(rateLimiter);
app.use('/uploads', express.static(path.resolve(__dirname, process.env.UPLOAD_PATH || './uploads')));
app.use('/api', routes);

app.get('/', (req, res) => {
    res.json({
        message: 'CORK Admin Panel API is running',
        status: 'success'
    });
});

app.use(errorHandler);

module.exports = app;
