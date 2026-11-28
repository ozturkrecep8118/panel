const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const rateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: 'Too many requests. Please try again later.'
        });
    },
    keyGenerator: ipKeyGenerator
});

module.exports = { rateLimiter };
