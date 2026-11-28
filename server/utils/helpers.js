const createSlug = (text = '') =>
    text
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');

const formatResponse = (success, message, data = null) => ({
    success,
    message,
    data
});

module.exports = {
    createSlug,
    formatResponse
};
