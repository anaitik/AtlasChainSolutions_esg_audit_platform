/**
 * Global error handling middleware
 */
const errorHandler = (err, req, res, next) => {
    console.error('Error:', err);

    // Default error
    let error = {
        message: err.message || 'Internal Server Error',
        status: err.status || 500
    };

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        error.message = 'Invalid token';
        error.status = 401;
    }

    if (err.name === 'TokenExpiredError') {
        error.message = 'Token expired';
        error.status = 401;
    }

    // Validation errors
    if (err.name === 'ValidationError') {
        error.message = Object.values(err.errors).map(val => val.message).join(', ');
        error.status = 400;
    }

    // Cast errors (MongoDB)
    if (err.name === 'CastError') {
        error.message = 'Invalid ID format';
        error.status = 400;
    }

    // Duplicate key errors
    if (err.code === 11000) {
        error.message = 'Duplicate field value';
        error.status = 400;
    }

    // Axios errors (service communication)
    if (err.isAxiosError) {
        error.message = err.response ? .data ? .message || 'Service communication error';
        error.status = err.response ? .status || 500;
    }

    // GraphQL errors
    if (err.extensions) {
        error.message = err.message;
        error.status = err.extensions.code === 'UNAUTHENTICATED' ? 401 :
            err.extensions.code === 'FORBIDDEN' ? 403 : 500;
    }

    // Don't leak error details in production
    if (process.env.NODE_ENV === 'production' && error.status === 500) {
        error.message = 'Internal Server Error';
    }

    res.status(error.status).json({
        error: error.message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
};

module.exports = errorHandler;