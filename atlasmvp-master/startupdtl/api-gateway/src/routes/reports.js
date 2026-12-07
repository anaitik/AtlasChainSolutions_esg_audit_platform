const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const {
    reportingEngineService,
    hashAnchorService
} = require('../services/serviceClients');

// All routes require authentication
router.use(authenticateToken);

/**
 * @route GET /reports
 * @desc Get list of reports with optional filtering
 * @access Private (Admin, Auditor, Supplier)
 */
router.get('/', authorizeRoles('admin', 'auditor', 'supplier'), async(req, res) => {
    try {
        const { company_id, template_type, file_format, skip = 0, limit = 100 } = req.query;
        const result = await reportingEngineService.getReports(
            company_id ? parseInt(company_id) : undefined,
            template_type,
            file_format,
            parseInt(skip),
            parseInt(limit)
        );
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Report retrieval failed',
            message: error.message
        });
    }
});

/**
 * @route GET /reports/:reportId
 * @desc Get specific report by ID
 * @access Private (Admin, Auditor, Supplier)
 */
router.get('/:reportId', authorizeRoles('admin', 'auditor', 'supplier'), async(req, res) => {
    try {
        const { reportId } = req.params;
        const result = await reportingEngineService.getReport(parseInt(reportId));
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Report retrieval failed',
            message: error.message
        });
    }
});

/**
 * @route POST /reports/generate
 * @desc Generate new ESG report
 * @access Private (Admin, Auditor, Supplier)
 */
router.post('/generate', authorizeRoles('admin', 'auditor', 'supplier'), async(req, res) => {
    try {
        const result = await reportingEngineService.generateReport(req.body);
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Report generation failed',
            message: error.message
        });
    }
});

/**
 * @route DELETE /reports/:reportId
 * @desc Delete specific report
 * @access Private (Admin)
 */
router.delete('/:reportId', authorizeRoles('admin'), async(req, res) => {
    try {
        const { reportId } = req.params;
        const result = await reportingEngineService.deleteReport(parseInt(reportId));
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Report deletion failed',
            message: error.message
        });
    }
});

/**
 * @route GET /reports/company/:companyId
 * @desc Get reports for specific company
 * @access Private (Admin, Auditor, Supplier)
 */
router.get('/company/:companyId', authorizeRoles('admin', 'auditor', 'supplier'), async(req, res) => {
    try {
        const { companyId } = req.params;
        const { template_type, file_format, skip = 0, limit = 100 } = req.query;
        const result = await reportingEngineService.getReports(
            parseInt(companyId),
            template_type,
            file_format,
            parseInt(skip),
            parseInt(limit)
        );
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Company report retrieval failed',
            message: error.message
        });
    }
});

/**
 * @route GET /reports/analysis/:companyId/processed
 * @desc Get processed ESG data for analysis
 * @access Private (Admin, Auditor)
 */
router.get('/analysis/:companyId/processed', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { companyId } = req.params;
        const { reporting_period, template_type } = req.query;
        const result = await reportingEngineService.getProcessedESGData(
            parseInt(companyId),
            reporting_period,
            template_type
        );
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Processed ESG data retrieval failed',
            message: error.message
        });
    }
});

/**
 * @route GET /reports/analysis/:companyId/trends
 * @desc Get ESG trends for company
 * @access Private (Admin, Auditor)
 */
router.get('/analysis/:companyId/trends', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { companyId } = req.params;
        const { periods = 4 } = req.query;
        const result = await reportingEngineService.getESGTrends(
            parseInt(companyId),
            parseInt(periods)
        );
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'ESG trends retrieval failed',
            message: error.message
        });
    }
});

/**
 * @route GET /reports/versioning/:companyId/history
 * @desc Get version history for company reports
 * @access Private (Admin, Auditor)
 */
router.get('/versioning/:companyId/history', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { companyId } = req.params;
        const { template_type } = req.query;
        const result = await reportingEngineService.getVersionHistory(
            parseInt(companyId),
            template_type
        );
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Version history retrieval failed',
            message: error.message
        });
    }
});

/**
 * @route GET /reports/versioning/:companyId/latest
 * @desc Get latest version for company reports
 * @access Private (Admin, Auditor)
 */
router.get('/versioning/:companyId/latest', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { companyId } = req.params;
        const { template_type } = req.query;
        const result = await reportingEngineService.getLatestVersion(
            parseInt(companyId),
            template_type
        );
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Latest version retrieval failed',
            message: error.message
        });
    }
});

/**
 * @route GET /reports/versioning/:companyId/next
 * @desc Get next version for company reports
 * @access Private (Admin, Auditor)
 */
router.get('/versioning/:companyId/next', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { companyId } = req.params;
        const { template_type } = req.query;
        const result = await reportingEngineService.getNextVersion(
            parseInt(companyId),
            template_type
        );
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Next version retrieval failed',
            message: error.message
        });
    }
});

/**
 * @route GET /reports/versioning/:companyId/statistics
 * @desc Get version statistics for company
 * @access Private (Admin, Auditor)
 */
router.get('/versioning/:companyId/statistics', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { companyId } = req.params;
        const result = await reportingEngineService.getVersionStatistics(parseInt(companyId));
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Version statistics retrieval failed',
            message: error.message
        });
    }
});

/**
 * @route POST /reports/versioning/:companyId/cleanup
 * @desc Cleanup old versions for company
 * @access Private (Admin)
 */
router.post('/versioning/:companyId/cleanup', authorizeRoles('admin'), async(req, res) => {
    try {
        const { companyId } = req.params;
        const { keep_versions = 5 } = req.body;
        const result = await reportingEngineService.cleanupOldVersions(
            parseInt(companyId),
            keep_versions
        );
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Version cleanup failed',
            message: error.message
        });
    }
});

/**
 * @route POST /reports/anchor
 * @desc Anchor ESG data to blockchain
 * @access Private (Admin, Auditor)
 */
router.post('/anchor', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { record_id, company_id, data } = req.body;
        const processId = `anchor_${record_id}_${Date.now()}`;
        const userId = req.user.id;

        // Start blockchain anchoring tracking
        global.wsService.trackBlockchainAnchoring(processId, userId, {
            record_id,
            company_id,
            data
        });

        // Process anchoring asynchronously
        setTimeout(async() => {
            try {
                const result = await hashAnchorService.anchorESGRecord(record_id, company_id, data);

                // Broadcast blockchain update
                global.wsService.broadcastBlockchainUpdate(company_id, result.hash, 'anchored', {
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
            record_id,
            company_id,
            message: 'Blockchain anchoring started',
            status: 'processing',
            websocket: {
                endpoint: `ws://localhost:${process.env.PORT || 4000}`,
                events: ['progress_started', 'progress_update', 'blockchain_updated']
            }
        });
    } catch (error) {
        res.status(500).json({
            error: 'Data anchoring failed',
            message: error.message
        });
    }
});

/**
 * @route GET /reports/anchor/:hash
 * @desc Get anchored record by hash
 * @access Private (Admin, Auditor)
 */
router.get('/anchor/:hash', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { hash } = req.params;
        const result = await hashAnchorService.getAnchoredRecord(hash);
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Anchored record retrieval failed',
            message: error.message
        });
    }
});

/**
 * @route GET /reports/anchor/company/:companyId
 * @desc Get anchored records for company
 * @access Private (Admin, Auditor)
 */
router.get('/anchor/company/:companyId', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { companyId } = req.params;
        const result = await hashAnchorService.getAnchoredRecordsByCompany(companyId);
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Company anchored records retrieval failed',
            message: error.message
        });
    }
});

module.exports = router;