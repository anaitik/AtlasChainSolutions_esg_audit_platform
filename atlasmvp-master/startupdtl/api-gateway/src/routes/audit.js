const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { reportingEngineService } = require('../services/serviceClients');

// All routes require authentication
router.use(authenticateToken);

/**
 * @route POST /audit
 * @desc Create a new audit record
 * @access Private (Admin, Auditor)
 */
router.post('/', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const result = await reportingEngineService.createAudit(req.body);
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Audit creation failed',
            message: error.message
        });
    }
});

/**
 * @route GET /audit
 * @desc Get list of audits with optional filtering
 * @access Private (Admin, Auditor)
 */
router.get('/', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { company_id, audit_status, skip = 0, limit = 100 } = req.query;
        const result = await reportingEngineService.getAudits({
            company_id: company_id ? parseInt(company_id) : undefined,
            audit_status,
            skip: parseInt(skip),
            limit: parseInt(limit)
        });
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Audit retrieval failed',
            message: error.message
        });
    }
});

/**
 * @route GET /audit/:auditId
 * @desc Get specific audit by ID
 * @access Private (Admin, Auditor)
 */
router.get('/:auditId', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { auditId } = req.params;
        const result = await reportingEngineService.getAudit(parseInt(auditId));
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Audit retrieval failed',
            message: error.message
        });
    }
});

/**
 * @route PATCH /audit/:auditId
 * @desc Update audit status and details
 * @access Private (Admin, Auditor)
 */
router.patch('/:auditId', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { auditId } = req.params;
        const result = await reportingEngineService.updateAudit(parseInt(auditId), req.body);
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Audit update failed',
            message: error.message
        });
    }
});

/**
 * @route POST /audit/:auditId/mark-passed
 * @desc Mark audit as passed and trigger payment webhook
 * @access Private (Admin, Auditor)
 */
router.post('/:auditId/mark-passed', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { auditId } = req.params;
        const { audit_score, auditor_name, audit_notes } = req.body;
        const processId = `audit_${auditId}_${Date.now()}`;
        const userId = req.user.id;

        // Start audit processing tracking
        global.wsService.trackAuditProcessing(processId, userId, {
            auditId: parseInt(auditId),
            audit_score,
            auditor_name,
            audit_notes
        });

        // Process audit asynchronously
        setTimeout(async() => {
            try {
                const result = await reportingEngineService.markAuditPassed(
                    parseInt(auditId),
                    audit_score,
                    auditor_name,
                    audit_notes
                );

                // Broadcast audit update
                global.wsService.broadcastAuditUpdate(auditId, 'passed', {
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
            auditId: parseInt(auditId),
            message: 'Audit processing started',
            status: 'processing',
            websocket: {
                endpoint: `ws://localhost:${process.env.PORT || 4000}`,
                events: ['progress_started', 'progress_update', 'audit_updated']
            }
        });
    } catch (error) {
        res.status(500).json({
            error: 'Audit marking failed',
            message: error.message
        });
    }
});

/**
 * @route GET /audit/company/:companyId
 * @desc Get audits for specific company
 * @access Private (Admin, Auditor)
 */
router.get('/company/:companyId', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { companyId } = req.params;
        const { audit_status, skip = 0, limit = 100 } = req.query;
        const result = await reportingEngineService.getAudits({
            company_id: parseInt(companyId),
            audit_status,
            skip: parseInt(skip),
            limit: parseInt(limit)
        });
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Company audit retrieval failed',
            message: error.message
        });
    }
});

/**
 * @route GET /audit/status/:status
 * @desc Get audits by status
 * @access Private (Admin, Auditor)
 */
router.get('/status/:status', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { status } = req.params;
        const { skip = 0, limit = 100 } = req.query;
        const result = await reportingEngineService.getAudits({
            audit_status: status,
            skip: parseInt(skip),
            limit: parseInt(limit)
        });
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Status-based audit retrieval failed',
            message: error.message
        });
    }
});

/**
 * @route GET /audit/webhooks/status
 * @desc Get webhook service status
 * @access Private (Admin)
 */
router.get('/webhooks/status', authorizeRoles('admin'), async(req, res) => {
    try {
        const result = await reportingEngineService.getWebhookStatus();
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Webhook status check failed',
            message: error.message
        });
    }
});

module.exports = router;