const express = require('express');
const router = express.Router();
const authRoutes = require('./authRoutes');
const adminRoutes = require('./adminRoutes');
const publicRoutes = require('./publicRoutes');

router.use('/auth', authRoutes);
router.use('/public', publicRoutes);
router.use('/admin', adminRoutes);

router.get('/health', (req, res) => {
    res.json({
        success: true,
        message: 'API healthy',
        timestamp: new Date().toISOString()
    });
});

module.exports = router;
