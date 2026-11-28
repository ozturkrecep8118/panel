const errorHandler = (err, req, res, next) => {
    const statusCode = err.statusCode || 500;

    if (process.env.NODE_ENV !== 'test') {
        console.error(`[${new Date().toISOString()}] ${err.message}`);
    }

    const isDevelopment = process.env.NODE_ENV === 'development';

    res.status(statusCode).json({
        success: false,
        message: isDevelopment ? (err.message || 'Internal Server Error') : 'Internal Server Error',
        ...(isDevelopment && { stack: err.stack })
    });
};

module.exports = { errorHandler };
