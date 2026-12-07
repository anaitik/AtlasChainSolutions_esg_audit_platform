const jwt = require('jsonwebtoken');

class AuthMiddleware {
    constructor() {
        this.secretKey = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';
        this.tokenExpiry = process.env.JWT_EXPIRY || '24h';
    }

    // Generate JWT token
    generateToken(payload) {
        try {
            return jwt.sign(payload, this.secretKey, {
                expiresIn: this.tokenExpiry,
                issuer: 'signature-service',
                audience: 'signature-service-client'
            });
        } catch (error) {
            console.error('Failed to generate JWT token:', error);
            throw new Error('Token generation failed');
        }
    }

    // Verify JWT token
    verifyToken(token) {
        try {
            return jwt.verify(token, this.secretKey, {
                issuer: 'signature-service',
                audience: 'signature-service-client'
            });
        } catch (error) {
            if (error.name === 'TokenExpiredError') {
                throw new Error('Token has expired');
            } else if (error.name === 'JsonWebTokenError') {
                throw new Error('Invalid token');
            } else {
                throw new Error('Token verification failed');
            }
        }
    }

    // Middleware to authenticate requests
    authenticate() {
        return (req, res, next) => {
            try {
                const authHeader = req.headers.authorization;

                if (!authHeader) {
                    return res.status(401).json({
                        error: 'Authorization header required',
                        code: 'MISSING_AUTH_HEADER'
                    });
                }

                const token = authHeader.startsWith('Bearer ') ?
                    authHeader.slice(7) :
                    authHeader;

                if (!token) {
                    return res.status(401).json({
                        error: 'Bearer token required',
                        code: 'MISSING_BEARER_TOKEN'
                    });
                }

                const decoded = this.verifyToken(token);
                req.user = decoded;
                next();
            } catch (error) {
                return res.status(401).json({
                    error: error.message,
                    code: 'AUTHENTICATION_FAILED'
                });
            }
        };
    }

    // Middleware for optional authentication
    optionalAuth() {
        return (req, res, next) => {
            try {
                const authHeader = req.headers.authorization;

                if (authHeader) {
                    const token = authHeader.startsWith('Bearer ') ?
                        authHeader.slice(7) :
                        authHeader;

                    if (token) {
                        const decoded = this.verifyToken(token);
                        req.user = decoded;
                    }
                }

                next();
            } catch (error) {
                // For optional auth, we don't fail the request
                console.warn('Optional authentication failed:', error.message);
                next();
            }
        };
    }

    // Generate API key token (for service-to-service communication)
    generateApiKey(serviceName, permissions = []) {
        const payload = {
            type: 'api_key',
            service: serviceName,
            permissions: permissions,
            iat: Math.floor(Date.now() / 1000)
        };

        return this.generateToken(payload);
    }

    // Check if user has required permission
    requirePermission(permission) {
        return (req, res, next) => {
            if (!req.user) {
                return res.status(401).json({
                    error: 'Authentication required',
                    code: 'AUTHENTICATION_REQUIRED'
                });
            }

            if (req.user.type === 'api_key') {
                if (!req.user.permissions || !req.user.permissions.includes(permission)) {
                    return res.status(403).json({
                        error: `Permission '${permission}' required`,
                        code: 'INSUFFICIENT_PERMISSIONS'
                    });
                }
            }

            next();
        };
    }

    // Admin-only middleware
    requireAdmin() {
        return (req, res, next) => {
            if (!req.user) {
                return res.status(401).json({
                    error: 'Authentication required',
                    code: 'AUTHENTICATION_REQUIRED'
                });
            }

            if (req.user.type === 'api_key') {
                if (!req.user.permissions || !req.user.permissions.includes('admin')) {
                    return res.status(403).json({
                        error: 'Admin permissions required',
                        code: 'ADMIN_REQUIRED'
                    });
                }
            } else if (req.user.role !== 'admin') {
                return res.status(403).json({
                    error: 'Admin role required',
                    code: 'ADMIN_ROLE_REQUIRED'
                });
            }

            next();
        };
    }
}

module.exports = new AuthMiddleware();