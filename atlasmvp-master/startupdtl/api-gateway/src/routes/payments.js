const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { paymentAutomatorService } = require('../services/serviceClients');

// All routes require authentication
router.use(authenticateToken);

/**
 * @route POST /payments/process
 * @desc Process payment for audit passed
 * @access Private (Admin, Auditor)
 */
router.post('/process', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const result = await paymentAutomatorService.processPayment(req.body);
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Payment processing failed',
            message: error.message
        });
    }
});

/**
 * @route GET /payments/:paymentId/status
 * @desc Get payment status by ID
 * @access Private (Admin, Auditor)
 */
router.get('/:paymentId/status', authorizeRoles('admin', 'auditor'), async(req, res) => {
    try {
        const { paymentId } = req.params;
        const result = await paymentAutomatorService.getPaymentStatus(paymentId);
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Payment status retrieval failed',
            message: error.message
        });
    }
});

/**
 * @route POST /payments/test
 * @desc Test payment processing
 * @access Private (Admin)
 */
router.post('/test', authorizeRoles('admin'), async(req, res) => {
    try {
        const result = await paymentAutomatorService.testPayment(req.body);
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Payment test failed',
            message: error.message
        });
    }
});

/**
 * @route GET /payments/health
 * @desc Get payment automator health status
 * @access Private (Admin)
 */
router.get('/health', authorizeRoles('admin'), async(req, res) => {
    try {
        const result = await paymentAutomatorService.healthCheck();
        res.json(result);
    } catch (error) {
        res.status(500).json({
            error: 'Payment automator health check failed',
            message: error.message
        });
    }
});

module.exports = router;



