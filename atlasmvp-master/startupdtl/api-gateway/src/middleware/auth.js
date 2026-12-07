const jwt = require('jsonwebtoken');
const { User } = require('../models/User');

// JWT Secret from environment
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

/**
 * Middleware to authenticate JWT tokens
 */
const authenticateToken = async(req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

        if (!token) {
            return res.status(401).json({
                error: 'Access denied',
                message: 'No token provided'
            });
        }

        // Verify token
        const decoded = jwt.verify(token, JWT_SECRET);

        // Get user from database (in a real app, you'd fetch from DB)
        const user = await User.findById(decoded.userId);
        if (!user) {
            return res.status(401).json({
                error: 'Access denied',
                message: 'Invalid token - user not found'
            });
        }

        // Add user info to request
        req.user = {
            id: user.id,
            email: user.email,
            role: user.role,
            companyId: user.companyId
        };

        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                error: 'Access denied',
                message: 'Token expired'
            });
        } else if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                error: 'Access denied',
                message: 'Invalid token'
            });
        } else {
            console.error('Authentication error:', error);
            return res.status(500).json({
                error: 'Internal server error',
                message: 'Authentication failed'
            });
        }
    }
};

/**
 * Middleware to authorize specific roles
 */
const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                error: 'Access denied',
                message: 'Authentication required'
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                error: 'Access denied',
                message: `Access denied. Required roles: ${roles.join(', ')}`
            });
        }

        next();
    };
};

/**
 * Generate JWT token
 */
const generateToken = (payload) => {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

/**
 * Generate refresh token
 */
const generateRefreshToken = (payload) => {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' });
};

/**
 * Verify refresh token
 */
const verifyRefreshToken = (token) => {
    return jwt.verify(token, JWT_SECRET);
};

module.exports = {
    authenticateToken,
    authorizeRoles,
    generateToken,
    generateRefreshToken,
    verifyRefreshToken
};