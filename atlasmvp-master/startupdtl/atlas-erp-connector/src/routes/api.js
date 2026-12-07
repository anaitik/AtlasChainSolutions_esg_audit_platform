const express = require('express');
const router = express.Router();
const connectorManager = require('../services/connectorManager');
const normalizationService = require('../services/normalizationService');
const integrationService = require('../services/integrationService');
const { apiResponseSchema } = require('../schemas/unifiedSchema');
const logger = require('../utils/logger');

/**
 * Middleware for error handling
 */
const handleError = (res, error, operation) => {
    logger.error(`API Error in ${operation}:`, error);

    const response = {
        success: false,
        error: error.message || 'Internal server error',
        timestamp: new Date().toISOString()
    };

    res.status(error.status || 500).json(response);
};

/**
 * Middleware for success response formatting
 */
const formatSuccessResponse = (res, data, message = 'Success') => {
    const response = {
        success: true,
        data,
        message,
        timestamp: new Date().toISOString()
    };

    res.json(response);
};

/**
 * GET /api/health
 * Health check endpoint
 */
router.get('/health', async(req, res) => {
    try {
        const connectors = connectorManager.getConnectors();
        const healthStatus = {
            status: 'healthy',
            timestamp: new Date().toISOString(),
            connectors: {}
        };

        // Check each connector's health
        for (const [name, connector] of connectors) {
            try {
                const isHealthy = await connector.testConnection();
                healthStatus.connectors[name] = {
                    status: isHealthy ? 'healthy' : 'unhealthy',
                    connected: connector.isConnected
                };
            } catch (error) {
                healthStatus.connectors[name] = {
                    status: 'unhealthy',
                    connected: false,
                    error: error.message
                };
            }
        }

        formatSuccessResponse(res, healthStatus, 'Health check completed');
    } catch (error) {
        handleError(res, error, 'health check');
    }
});

/**
 * GET /api/connectors
 * Get list of available connectors and their status
 */
router.get('/connectors', async(req, res) => {
    try {
        const connectors = connectorManager.getConnectors();
        const connectorStatus = [];

        for (const [, connector] of connectors) {
            connectorStatus.push(connector.getStatus());
        }

        formatSuccessResponse(res, connectorStatus, 'Connector status retrieved');
    } catch (error) {
        handleError(res, error, 'get connectors');
    }
});

/**
 * GET /api/invoices
 * Fetch invoices from all connected systems
 */
router.get('/invoices', async(req, res) => {
    try {
        const { system, ...filters } = req.query;
        const connectors = connectorManager.getConnectors();
        const allInvoices = [];

        // If specific system requested, only fetch from that system
        if (system) {
            const connector = connectors.get(system);
            if (!connector) {
                return res.status(404).json({
                    success: false,
                    error: `Connector '${system}' not found`,
                    timestamp: new Date().toISOString()
                });
            }

            const invoices = await connector.fetchInvoices(filters);
            allInvoices.push(...invoices);
        } else {
            // Fetch from all connectors
            for (const [name, connector] of connectors) {
                try {
                    const invoices = await connector.fetchInvoices(filters);
                    allInvoices.push(...invoices);
                } catch (error) {
                    logger.warn(`Failed to fetch invoices from ${name}:`, error.message);
                }
            }
        }

        formatSuccessResponse(res, allInvoices, `Retrieved ${allInvoices.length} invoices`);
    } catch (error) {
        handleError(res, error, 'fetch invoices');
    }
});

/**
 * GET /api/purchase-orders
 * Fetch purchase orders from all connected systems
 */
router.get('/purchase-orders', async(req, res) => {
    try {
        const { system, ...filters } = req.query;
        const connectors = connectorManager.getConnectors();
        const allOrders = [];

        // If specific system requested, only fetch from that system
        if (system) {
            const connector = connectors.get(system);
            if (!connector) {
                return res.status(404).json({
                    success: false,
                    error: `Connector '${system}' not found`,
                    timestamp: new Date().toISOString()
                });
            }

            const orders = await connector.fetchPurchaseOrders(filters);
            allOrders.push(...orders);
        } else {
            // Fetch from all connectors
            for (const [name, connector] of connectors) {
                try {
                    const orders = await connector.fetchPurchaseOrders(filters);
                    allOrders.push(...orders);
                } catch (error) {
                    logger.warn(`Failed to fetch purchase orders from ${name}:`, error.message);
                }
            }
        }

        formatSuccessResponse(res, allOrders, `Retrieved ${allOrders.length} purchase orders`);
    } catch (error) {
        handleError(res, error, 'fetch purchase orders');
    }
});

/**
 * GET /api/emissions
 * Fetch emissions data from all connected systems
 */
router.get('/emissions', async(req, res) => {
    try {
        const { system, ...filters } = req.query;
        const connectors = connectorManager.getConnectors();
        const allEmissions = [];

        // If specific system requested, only fetch from that system
        if (system) {
            const connector = connectors.get(system);
            if (!connector) {
                return res.status(404).json({
                    success: false,
                    error: `Connector '${system}' not found`,
                    timestamp: new Date().toISOString()
                });
            }

            const emissions = await connector.fetchEmissions(filters);
            allEmissions.push(...emissions);
        } else {
            // Fetch from all connectors
            for (const [name, connector] of connectors) {
                try {
                    const emissions = await connector.fetchEmissions(filters);
                    allEmissions.push(...emissions);
                } catch (error) {
                    logger.warn(`Failed to fetch emissions from ${name}:`, error.message);
                }
            }
        }

        formatSuccessResponse(res, allEmissions, `Retrieved ${allEmissions.length} emission records`);
    } catch (error) {
        handleError(res, error, 'fetch emissions');
    }
});

/**
 * POST /api/invoices
 * Send invoice data to external systems
 */
router.post('/invoices', async(req, res) => {
    try {
        const { system, data } = req.body;

        if (!system || !data) {
            return res.status(400).json({
                success: false,
                error: 'System and data are required',
                timestamp: new Date().toISOString()
            });
        }

        const connectors = connectorManager.getConnectors();
        const connector = connectors.get(system);

        if (!connector) {
            return res.status(404).json({
                success: false,
                error: `Connector '${system}' not found`,
                timestamp: new Date().toISOString()
            });
        }

        const result = await connector.sendData('/api/v1/invoices', data, 'POST');
        formatSuccessResponse(res, result, 'Invoice sent successfully');
    } catch (error) {
        handleError(res, error, 'send invoice');
    }
});

/**
 * POST /api/purchase-orders
 * Send purchase order data to external systems
 */
router.post('/purchase-orders', async(req, res) => {
    try {
        const { system, data } = req.body;

        if (!system || !data) {
            return res.status(400).json({
                success: false,
                error: 'System and data are required',
                timestamp: new Date().toISOString()
            });
        }

        const connectors = connectorManager.getConnectors();
        const connector = connectors.get(system);

        if (!connector) {
            return res.status(404).json({
                success: false,
                error: `Connector '${system}' not found`,
                timestamp: new Date().toISOString()
            });
        }

        const result = await connector.sendData('/api/v1/purchase-orders', data, 'POST');
        formatSuccessResponse(res, result, 'Purchase order sent successfully');
    } catch (error) {
        handleError(res, error, 'send purchase order');
    }
});

/**
 * POST /api/emissions
 * Send emissions data to external systems
 */
router.post('/emissions', async(req, res) => {
    try {
        const { system, data } = req.body;

        if (!system || !data) {
            return res.status(400).json({
                success: false,
                error: 'System and data are required',
                timestamp: new Date().toISOString()
            });
        }

        const connectors = connectorManager.getConnectors();
        const connector = connectors.get(system);

        if (!connector) {
            return res.status(404).json({
                success: false,
                error: `Connector '${system}' not found`,
                timestamp: new Date().toISOString()
            });
        }

        const result = await connector.sendData('/api/v1/emissions', data, 'POST');
        formatSuccessResponse(res, result, 'Emissions data sent successfully');
    } catch (error) {
        handleError(res, error, 'send emissions');
    }
});

/**
 * POST /api/normalize
 * Normalize external data to unified schema
 */
router.post('/normalize', async(req, res) => {
    try {
        const { data, dataType, sourceSystem } = req.body;

        if (!data || !dataType || !sourceSystem) {
            return res.status(400).json({
                success: false,
                error: 'Data, dataType, and sourceSystem are required',
                timestamp: new Date().toISOString()
            });
        }

        const normalizedData = normalizationService.normalize(data, dataType, sourceSystem);
        formatSuccessResponse(res, normalizedData, 'Data normalized successfully');
    } catch (error) {
        handleError(res, error, 'normalize data');
    }
});

/**
 * GET /api/schema
 * Get the unified schema definition
 */
router.get('/schema', (req, res) => {
    try {
        const schema = {
            description: 'Unified JSON schema for ERP data',
            fields: {
                supplier_id: { type: 'string', required: true, description: 'Unique identifier for the supplier' },
                invoice_id: { type: 'string', required: true, description: 'Unique identifier for the invoice/purchase order' },
                document_type: { type: 'string', required: true, enum: ['invoice', 'purchase_order', 'emission_record'] },
                status: { type: 'string', required: true, enum: ['pending', 'approved', 'rejected', 'paid', 'cancelled'] },
                amount: { type: 'number', required: true, description: 'Total amount in base currency' },
                currency: { type: 'string', default: 'EUR', description: 'ISO 4217 currency code' },
                emission_tonnes: { type: 'number', description: 'CO2 emissions in tonnes (required for emission_record)' },
                created_at: { type: 'string', required: true, format: 'ISO 8601', description: 'Document creation timestamp' },
                updated_at: { type: 'string', required: true, format: 'ISO 8601', description: 'Last update timestamp' },
                due_date: { type: 'string', format: 'ISO 8601', description: 'Payment due date' },
                line_items: { type: 'array', description: 'Detailed line items' },
                source_system: { type: 'string', required: true, description: 'Source ERP system' },
                external_id: { type: 'string', required: true, description: 'Original ID from source system' },
                metadata: { type: 'object', description: 'Additional system-specific data' },
                tags: { type: 'array', description: 'Document tags for categorization' }
            }
        };

        formatSuccessResponse(res, schema, 'Schema definition retrieved');
    } catch (error) {
        handleError(res, error, 'get schema');
    }
});

/**
 * POST /api/process
 * Process ERP data through the complete integration pipeline (mapping + validation)
 */
router.post('/process', async(req, res) => {
    try {
        const { data, dataType, sourceSystem, mappingRules } = req.body;

        if (!data || !dataType || !sourceSystem) {
            return res.status(400).json({
                success: false,
                error: 'Data, dataType, and sourceSystem are required',
                timestamp: new Date().toISOString()
            });
        }

        // Validate dataType
        const validDataTypes = ['invoice', 'purchase_order', 'emission_record'];
        if (!validDataTypes.includes(dataType)) {
            return res.status(400).json({
                success: false,
                error: `Invalid dataType. Must be one of: ${validDataTypes.join(', ')}`,
                timestamp: new Date().toISOString()
            });
        }

        const result = await integrationService.processData(data, dataType, sourceSystem, mappingRules);

        if (result.success) {
            formatSuccessResponse(res, result, 'Data processed successfully through integration pipeline');
        } else {
            res.status(500).json({
                success: false,
                error: result.error.message,
                integrationId: result.integrationId,
                timestamp: result.timestamp
            });
        }
    } catch (error) {
        handleError(res, error, 'process data through integration pipeline');
    }
});

/**
 * POST /api/invoices/process
 * Process invoice data through integration pipeline
 */
router.post('/invoices/process', async(req, res) => {
    try {
        const { data, sourceSystem, mappingRules } = req.body;

        if (!data || !sourceSystem) {
            return res.status(400).json({
                success: false,
                error: 'Data and sourceSystem are required',
                timestamp: new Date().toISOString()
            });
        }

        const result = await integrationService.processData(data, 'invoice', sourceSystem, mappingRules);

        if (result.success) {
            formatSuccessResponse(res, result, 'Invoice data processed successfully');
        } else {
            res.status(500).json({
                success: false,
                error: result.error.message,
                integrationId: result.integrationId,
                timestamp: result.timestamp
            });
        }
    } catch (error) {
        handleError(res, error, 'process invoice data');
    }
});

/**
 * POST /api/purchase-orders/process
 * Process purchase order data through integration pipeline
 */
router.post('/purchase-orders/process', async(req, res) => {
    try {
        const { data, sourceSystem, mappingRules } = req.body;

        if (!data || !sourceSystem) {
            return res.status(400).json({
                success: false,
                error: 'Data and sourceSystem are required',
                timestamp: new Date().toISOString()
            });
        }

        const result = await integrationService.processData(data, 'purchase_order', sourceSystem, mappingRules);

        if (result.success) {
            formatSuccessResponse(res, result, 'Purchase order data processed successfully');
        } else {
            res.status(500).json({
                success: false,
                error: result.error.message,
                integrationId: result.integrationId,
                timestamp: result.timestamp
            });
        }
    } catch (error) {
        handleError(res, error, 'process purchase order data');
    }
});

/**
 * POST /api/emissions/process
 * Process emissions data through integration pipeline
 */
router.post('/emissions/process', async(req, res) => {
    try {
        const { data, sourceSystem, mappingRules } = req.body;

        if (!data || !sourceSystem) {
            return res.status(400).json({
                success: false,
                error: 'Data and sourceSystem are required',
                timestamp: new Date().toISOString()
            });
        }

        const result = await integrationService.processData(data, 'emission_record', sourceSystem, mappingRules);

        if (result.success) {
            formatSuccessResponse(res, result, 'Emissions data processed successfully');
        } else {
            res.status(500).json({
                success: false,
                error: result.error.message,
                integrationId: result.integrationId,
                timestamp: result.timestamp
            });
        }
    } catch (error) {
        handleError(res, error, 'process emissions data');
    }
});

/**
 * GET /api/integration/health
 * Check connectivity to external services (schema-mapper and data-validator)
 */
router.get('/integration/health', async(req, res) => {
    try {
        const connectivity = await integrationService.testConnectivity();
        formatSuccessResponse(res, connectivity, 'Integration service connectivity checked');
    } catch (error) {
        handleError(res, error, 'check integration connectivity');
    }
});

module.exports = router;