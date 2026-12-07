const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config();

// Import services and routes
const connectorManager = require('./services/connectorManager');
const apiRoutes = require('./routes/api');
const logger = require('./utils/logger');

// Create Express app
const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key']
}));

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

// Health check endpoint (before API routes)
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        service: 'atlas-erp-connector',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// API routes
app.use('/api', apiRoutes);

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        service: 'Atlas ERP Connector',
        version: '1.0.0',
        description: 'Node.js microservice for connecting to external ERP systems',
        endpoints: {
            health: '/health',
            api: '/api',
            connectors: '/api/connectors',
            invoices: '/api/invoices',
            purchaseOrders: '/api/purchase-orders',
            emissions: '/api/emissions',
            schema: '/api/schema',
            process: '/api/process',
            integrationHealth: '/api/integration/health'
        },
        documentation: 'https://github.com/your-org/atlas-erp-connector'
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint not found',
        path: req.originalUrl,
        timestamp: new Date().toISOString()
    });
});

// Global error handler
app.use((error, req, res, next) => {
    logger.error('Unhandled error:', error);

    res.status(error.status || 500).json({
        success: false,
        error: process.env.NODE_ENV === 'production' ?
            'Internal server error' : error.message,
        timestamp: new Date().toISOString()
    });
});

// Graceful shutdown handling
process.on('SIGTERM', async() => {
    logger.info('SIGTERM received, shutting down gracefully...');
    await gracefulShutdown();
});

process.on('SIGINT', async() => {
    logger.info('SIGINT received, shutting down gracefully...');
    await gracefulShutdown();
});

process.on('uncaughtException', (error) => {
    logger.error('Uncaught Exception:', error);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
});

/**
 * Graceful shutdown function
 */
async function gracefulShutdown() {
    try {
        // Shutdown connector manager
        await connectorManager.shutdown();

        // Close server
        if (server) {
            server.close(() => {
                logger.info('HTTP server closed');
                process.exit(0);
            });
        } else {
            process.exit(0);
        }
    } catch (error) {
        logger.error('Error during graceful shutdown:', error);
        process.exit(1);
    }
}

// Initialize and start server
async function startServer() {
    try {
        // Initialize connector manager
        logger.info('Initializing connector manager...');
        await connectorManager.initialize();

        // Connect all connectors
        logger.info('Connecting to ERP systems...');
        await connectorManager.connectAll();

        // Start HTTP server
        const PORT = process.env.PORT || 3000;
        const HOST = process.env.HOST || 'localhost';

        const server = app.listen(PORT, HOST, () => {
            logger.info(`Atlas ERP Connector server running on http://${HOST}:${PORT}`);
            logger.info('Available endpoints:');
            logger.info(`  Health: http://${HOST}:${PORT}/health`);
            logger.info(`  API: http://${HOST}:${PORT}/api`);
            logger.info(`  Connectors: http://${HOST}:${PORT}/api/connectors`);
            logger.info(`  Invoices: http://${HOST}:${PORT}/api/invoices`);
            logger.info(`  Purchase Orders: http://${HOST}:${PORT}/api/purchase-orders`);
            logger.info(`  Emissions: http://${HOST}:${PORT}/api/emissions`);
        });

        // Store server reference for graceful shutdown
        global.server = server;

    } catch (error) {
        logger.error('Failed to start server:', error);
        process.exit(1);
    }
}

// Start the server
if (require.main === module) {
    startServer();
}

module.exports = app;