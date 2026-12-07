require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const winston = require('winston');

// Import routes and middleware
const signatureRoutes = require('./routes/signature');
const auth = require('./middleware/auth');
const KeyManager = require('./services/keyManager');

// Initialize logger
const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
    ),
    defaultMeta: { service: 'signature-service' },
    transports: [
        new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
        new winston.transports.File({ filename: 'logs/combined.log' }),
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.simple()
            )
        })
    ]
});

// Create Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
        },
    },
}));

// CORS configuration
app.use(cors({
    origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
    methods: ['GET', 'POST', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.RATE_LIMIT_MAX || 100, // limit each IP to 100 requests per windowMs
    message: {
        error: 'Too many requests from this IP, please try again later.',
        code: 'RATE_LIMIT_EXCEEDED'
    },
    standardHeaders: true,
    legacyHeaders: false,
});

// Apply rate limiting to all requests
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
    logger.info(`${req.method} ${req.path}`, {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        timestamp: new Date().toISOString()
    });
    next();
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        service: 'signature-service',
        version: '1.0.0'
    });
});

// API documentation endpoint
app.get('/', (req, res) => {
    res.json({
        service: 'Signature Service',
        version: '1.0.0',
        description: 'Node.js service for ECDSA signature generation, verification, and key rotation with JWT authentication',
        endpoints: {
            'POST /sign': 'Generate digital signature (requires authentication)',
            'POST /verify': 'Verify digital signature (optional authentication)',
            'GET /keys/current': 'Get current public key (public)',
            'GET /keys/:keyId': 'Get specific public key (public)',
            'GET /keys': 'Get all keys (admin only)',
            'POST /keys/rotate': 'Rotate to new key (admin only)',
            'DELETE /keys/:keyId': 'Delete specific key (admin only)',
            'POST /auth/token': 'Generate JWT token for testing',
            'POST /auth/api-key': 'Generate API key (admin only)',
            'GET /health': 'Health check'
        },
        authentication: {
            type: 'JWT Bearer Token',
            header: 'Authorization: Bearer <token>',
            tokenEndpoint: 'POST /auth/token'
        },
        algorithms: {
            signature: 'ECDSA-SHA256',
            curve: 'secp256k1'
        }
    });
});

// Mount signature routes
app.use('/', signatureRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
    logger.error('Unhandled error:', {
        error: err.message,
        stack: err.stack,
        path: req.path,
        method: req.method,
        ip: req.ip
    });

    res.status(err.status || 500).json({
        error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
        code: 'INTERNAL_SERVER_ERROR',
        timestamp: new Date().toISOString()
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        error: 'Endpoint not found',
        code: 'NOT_FOUND',
        path: req.originalUrl,
        timestamp: new Date().toISOString()
    });
});

// Graceful shutdown handling
process.on('SIGTERM', () => {
    logger.info('SIGTERM received, shutting down gracefully');
    process.exit(0);
});

process.on('SIGINT', () => {
    logger.info('SIGINT received, shutting down gracefully');
    process.exit(0);
});

// Initialize KeyManager and start server
async function startServer() {
    try {
        // Initialize KeyManager
        const keyManager = new KeyManager();
        await keyManager.init();

        // Make KeyManager available to routes
        app.locals.keyManager = keyManager;

        // Start server
        app.listen(PORT, () => {
            logger.info(`Signature service started on port ${PORT}`, {
                port: PORT,
                environment: process.env.NODE_ENV || 'development',
                timestamp: new Date().toISOString()
            });

            console.log(`
🚀 Signature Service is running!
📍 Port: ${PORT}
🌍 Environment: ${process.env.NODE_ENV || 'development'}
📖 API Documentation: http://localhost:${PORT}
🔐 Authentication: JWT Bearer Token
🔑 Algorithm: ECDSA-SHA256 with secp256k1 curve

Available endpoints:
  POST /sign          - Generate digital signature
  POST /verify        - Verify digital signature  
  GET  /keys/current  - Get current public key
  POST /auth/token    - Generate JWT token
  GET  /health        - Health check
  `);
        });
    } catch (error) {
        logger.error('Failed to start server:', error);
        process.exit(1);
    }
}

startServer();

module.exports = app;