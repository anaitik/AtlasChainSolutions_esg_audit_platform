const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const {
    schemaMapperService,
    dataValidatorService,
    atlasERPConnectorService
} = require('../services/serviceClients');

// All routes require authentication
router.use(authenticateToken);

/**
 * @route GET /data/schemas
 * @desc Get available schemas
 * @access Private (Admin, Auditor)
 */
router.get('/schemas/:schemaType', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { schemaType } = req.params;
        const schema = await schemaMapperService.getSchema(schemaType);
        res.json(schema);
    } catch (error) {
        res.status(500).json({
            error: 'Schema retrieval failed',
            message: error.message
        });
    }
});

/**
 * @route POST /data/map
 * @desc Map data using schema mapper
 * @access Private (Admin, Auditor, Supplier)
 */
router.post('/map', authorizeRoles('admin', 'auditor', 'supplier'), async(req, res) => {
    try {
        const { data, mappingRules, format } = req.body;
        const result = await schemaMapperService.mapData(data, mappingRules, format);
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Data mapping failed',
            message: error.message
        });
    }
});

/**
 * @route POST /data/validate
 * @desc Validate data using schema mapper
 * @access Private (Admin, Auditor, Supplier)
 */
router.post('/validate', authorizeRoles('admin', 'auditor', 'supplier'), async(req, res) => {
    try {
        const { data } = req.body;
        const result = await schemaMapperService.validateData(data);
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Data validation failed',
            message: error.message
        });
    }
});

/**
 * @route POST /data/validate-record
 * @desc Validate single record using data validator
 * @access Private (Admin, Auditor)
 */
router.post('/validate-record', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { record } = req.body;
        const result = await dataValidatorService.validateRecord(record);
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Record validation failed',
            message: error.message
        });
    }
});

/**
 * @route POST /data/validate-batch
 * @desc Validate multiple records using data validator
 * @access Private (Admin, Auditor)
 */
router.post('/validate-batch', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { records } = req.body;
        const result = await dataValidatorService.validateBatch(records);
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Batch validation failed',
            message: error.message
        });
    }
});

/**
 * @route POST /data/process
 * @desc Process data through ERP connector
 * @access Private (Admin, Supplier)
 */
router.post('/process', authorizeRoles('admin', 'supplier'), async(req, res) => {
    try {
        const processId = `process_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const userId = req.user.id;

        // Start progress tracking
        global.wsService.trackDataProcessing(processId, userId, req.body);

        // Process data asynchronously
        setTimeout(async() => {
            try {
                const result = await atlasERPConnectorService.processData(req.body);

                // Broadcast completion
                global.wsService.broadcastDataProcessed(req.user.companyId, {
                    processId,
                    result,
                    timestamp: new Date()
                });
            } catch (error) {
                global.wsService.failProgress(processId, error);
            }
        }, 1000);

        res.json({
            processId,
            message: 'Data processing started',
            status: 'processing',
            websocket: {
                endpoint: `ws://localhost:${process.env.PORT || 4000}`,
                events: ['progress_started', 'progress_update', 'data_processed']
            }
        });
    } catch (error) {
        res.status(500).json({
            error: 'Data processing failed',
            message: error.message
        });
    }
});

/**
 * @route POST /data/invoices/process
 * @desc Process invoice data through ERP connector
 * @access Private (Admin, Supplier)
 */
router.post('/invoices/process', authorizeRoles('admin', 'supplier'), async(req, res) => {
    try {
        const result = await atlasERPConnectorService.processInvoice(req.body);
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Invoice processing failed',
            message: error.message
        });
    }
});

/**
 * @route POST /data/purchase-orders/process
 * @desc Process purchase order data through ERP connector
 * @access Private (Admin, Supplier)
 */
router.post('/purchase-orders/process', authorizeRoles('admin', 'supplier'), async(req, res) => {
    try {
        const result = await atlasERPConnectorService.processPurchaseOrder(req.body);
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Purchase order processing failed',
            message: error.message
        });
    }
});

/**
 * @route POST /data/emissions/process
 * @desc Process emissions data through ERP connector
 * @access Private (Admin, Supplier)
 */
router.post('/emissions/process', authorizeRoles('admin', 'supplier'), async(req, res) => {
    try {
        const result = await atlasERPConnectorService.processEmissions(req.body);
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Emissions processing failed',
            message: error.message
        });
    }
});

/**
 * @route GET /data/connectors
 * @desc Get available ERP connectors
 * @access Private (Admin, Supplier)
 */
router.get('/connectors', authorizeRoles('admin', 'supplier'), async(req, res) => {
    try {
        const result = await atlasERPConnectorService.getConnectors();
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Connector retrieval failed',
            message: error.message
        });
    }
});

/**
 * @route GET /data/integration/health
 * @desc Check integration health
 * @access Private (Admin)
 */
router.get('/integration/health', authorizeRoles('admin'), async(req, res) => {
    try {
        const result = await atlasERPConnectorService.testIntegration();
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Integration health check failed',
            message: error.message
        });
    }
});

module.exports = router;