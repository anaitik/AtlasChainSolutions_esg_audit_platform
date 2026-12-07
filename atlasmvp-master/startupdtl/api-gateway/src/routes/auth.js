const express = require('express');
const Joi = require('joi');
const { User } = require('../models/User');
const { generateToken, generateRefreshToken, verifyRefreshToken } = require('../middleware/auth');

const router = express.Router();

// Validation schemas
const loginSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required()
});

const registerSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    role: Joi.string().valid('admin', 'supplier', 'auditor').default('supplier'),
    companyId: Joi.number().integer().positive().optional()
});

const refreshTokenSchema = Joi.object({
    refreshToken: Joi.string().required()
});

/**
 * POST /auth/login
 * Login user and return JWT tokens
 */
router.post('/login', async(req, res, next) => {
    try {
        // Validate request
        const { error, value } = loginSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                error: 'Validation error',
                message: error.details[0].message
            });
        }

        const { email, password } = value;

        // Find user
        const user = await User.findByEmail(email);
        if (!user) {
            return res.status(401).json({
                error: 'Authentication failed',
                message: 'Invalid email or password'
            });
        }

        // Check password
        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
            return res.status(401).json({
                error: 'Authentication failed',
                message: 'Invalid email or password'
            });
        }

        // Generate tokens
        const tokenPayload = {
            userId: user.id,
            email: user.email,
            role: user.role,
            companyId: user.companyId
        };

        const accessToken = generateToken(tokenPayload);
        const refreshToken = generateRefreshToken(tokenPayload);

        res.json({
            message: 'Login successful',
            user: user.toJSON(),
            accessToken,
            refreshToken,
            expiresIn: process.env.JWT_EXPIRES_IN || '24h'
        });

    } catch (error) {
        next(error);
    }
});

/**
 * POST /auth/register
 * Register new user (admin only)
 */
router.post('/register', async(req, res, next) => {
    try {
        // Validate request
        const { error, value } = registerSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                error: 'Validation error',
                message: error.details[0].message
            });
        }

        const { email, password, role, companyId } = value;

        // Check if user already exists
        const existingUser = await User.findByEmail(email);
        if (existingUser) {
            return res.status(400).json({
                error: 'User already exists',
                message: 'A user with this email already exists'
            });
        }

        // Create new user
        const newUser = await User.create({
            email,
            password,
            role,
            companyId
        });

        res.status(201).json({
            message: 'User created successfully',
            user: newUser.toJSON()
        });

    } catch (error) {
        next(error);
    }
});

/**
 * POST /auth/refresh
 * Refresh access token using refresh token
 */
router.post('/refresh', async(req, res, next) => {
    try {
        // Validate request
        const { error, value } = refreshTokenSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                error: 'Validation error',
                message: error.details[0].message
            });
        }

        const { refreshToken } = value;

        // Verify refresh token
        const decoded = verifyRefreshToken(refreshToken);

        // Get user
        const user = await User.findById(decoded.userId);
        if (!user) {
            return res.status(401).json({
                error: 'Invalid refresh token',
                message: 'User not found'
            });
        }

        // Generate new access token
        const tokenPayload = {
            userId: user.id,
            email: user.email,
            role: user.role,
            companyId: user.companyId
        };

        const newAccessToken = generateToken(tokenPayload);

        res.json({
            message: 'Token refreshed successfully',
            accessToken: newAccessToken,
            expiresIn: process.env.JWT_EXPIRES_IN || '24h'
        });

    } catch (error) {
        if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                error: 'Invalid refresh token',
                message: 'Refresh token is invalid or expired'
            });
        }
        next(error);
    }
});

/**
 * GET /auth/me
 * Get current user info
 */
router.get('/me', async(req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        if (!token) {
            return res.status(401).json({
                error: 'Access denied',
                message: 'No token provided'
            });
        }

        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret-key');

        const user = await User.findById(decoded.userId);
        if (!user) {
            return res.status(401).json({
                error: 'Access denied',
                message: 'User not found'
            });
        }

        res.json({
            user: user.toJSON()
        });

    } catch (error) {
        if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                error: 'Invalid token',
                message: 'Token is invalid or expired'
            });
        }
        next(error);
    }
});

/**
 * GET /auth/users
 * Get all users (admin only)
 */
router.get('/users', async(req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        if (!token) {
            return res.status(401).json({
                error: 'Access denied',
                message: 'No token provided'
            });
        }

        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret-key');

        const user = await User.findById(decoded.userId);
        if (!user || user.role !== 'admin') {
            return res.status(403).json({
                error: 'Access denied',
                message: 'Admin access required'
            });
        }

        const users = await User.findAll();
        res.json({
            users: users.map(user => user.toJSON())
        });

    } catch (error) {
        if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                error: 'Invalid token',
                message: 'Token is invalid or expired'
            });
        }
        next(error);
    }
});

module.exports = router;