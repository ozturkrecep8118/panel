const express = require('express');
const router = express.Router();

const {
    getSiteData,
    getPageBySlug,
    submitContactMessage,
    subscribeNewsletter
} = require('../controllers/publicController');

router.get('/site', getSiteData);
router.get('/pages/:slug', getPageBySlug);
router.post('/contact', submitContactMessage);
router.post('/newsletter', subscribeNewsletter);

module.exports = router;
