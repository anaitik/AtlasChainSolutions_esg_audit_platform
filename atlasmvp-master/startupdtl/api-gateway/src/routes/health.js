const express = require('express');
const axios = require('axios');

const router = express.Router();

// Service URLs from environment
const SERVICES = {
    schemaMapper: process.env.SCHEMA_MAPPER_URL || 'http://localhost:3000',
    dataValidator: process.env.DATA_VALIDATOR_URL || 'http://localhost:5000',
    hashAnchor: process.env.HASH_ANCHOR_URL || 'http://localhost:8080',
    reportingEngine: process.env.REPORTING_ENGINE_URL || 'http://localhost:8000'
};

/**
 * Check health of a single service
 */
async function checkServiceHealth(serviceName, url) {
    try {
        const response = await axios.get(`${url}/health`, { timeout: 5000 });
        return {
            name: serviceName,
            url: url,
            status: 'healthy',
            responseTime: response.headers['x-response-time'] || 'unknown',
            timestamp: new Date().toISOString()
        };
    } catch (error) {
        return {
            name: serviceName,
            url: url,
            status: 'unhealthy',
            error: error.message,
            timestamp: new Date().toISOString()
        };
    }
}

/**
 * GET /health
 * Basic health check
 */
router.get('/', (req, res) => {
    res.json({
        status: 'healthy',
        service: 'api-gateway',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

/**
 * GET /health/detailed
 * Detailed health check including all services
 */
router.get('/detailed', async(req, res) => {
    try {
        const serviceChecks = await Promise.all([
            checkServiceHealth('schema-mapper', SERVICES.schemaMapper),
            checkServiceHealth('data-validator', SERVICES.dataValidator),
            checkServiceHealth('hash-anchor', SERVICES.hashAnchor),
            checkServiceHealth('reporting-engine', SERVICES.reportingEngine)
        ]);

        const allHealthy = serviceChecks.every(service => service.status === 'healthy');
        const overallStatus = allHealthy ? 'healthy' : 'degraded';

        res.json({
            status: overallStatus,
            service: 'api-gateway',
            version: '1.0.0',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            services: serviceChecks,
            summary: {
                total: serviceChecks.length,
                healthy: serviceChecks.filter(s => s.status === 'healthy').length,
                unhealthy: serviceChecks.filter(s => s.status === 'unhealthy').length
            }
        });

    } catch (error) {
        res.status(500).json({
            status: 'error',
            service: 'api-gateway',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * GET /health/services
 * Check individual service health
 */
router.get('/services', async(req, res) => {
    try {
        const serviceChecks = await Promise.all([
            checkServiceHealth('schema-mapper', SERVICES.schemaMapper),
            checkServiceHealth('data-validator', SERVICES.dataValidator),
            checkServiceHealth('hash-anchor', SERVICES.hashAnchor),
            checkServiceHealth('reporting-engine', SERVICES.reportingEngine)
        ]);

        res.json({
            services: serviceChecks,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        res.status(500).json({
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

module.exports = router;