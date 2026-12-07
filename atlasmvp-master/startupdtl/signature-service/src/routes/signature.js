const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const crypto = require('crypto');

// POST /sign - Generate digital signature
router.post('/sign', auth.authenticate(), async(req, res) => {
    try {
        const { data, keyId } = req.body;
        const keyManager = req.app.locals.keyManager;

        if (!data) {
            return res.status(400).json({
                error: 'Data field is required',
                code: 'MISSING_DATA'
            });
        }

        // Convert data to string if it's an object
        const dataString = typeof data === 'string' ? data : JSON.stringify(data);

        // Generate signature
        const result = await keyManager.sign(dataString, keyId);

        // Log the signing operation
        console.log(`Signature generated for user ${req.user.sub || req.user.service} using key ${result.keyId}`);

        res.json({
            success: true,
            signature: result.signature,
            keyId: result.keyId,
            algorithm: result.algorithm,
            timestamp: result.timestamp,
            dataHash: crypto.createHash('sha256').update(dataString).digest('hex')
        });
    } catch (error) {
        console.error('Sign endpoint error:', error);
        res.status(500).json({
            error: 'Failed to generate signature',
            code: 'SIGNATURE_GENERATION_FAILED',
            details: error.message
        });
    }
});

// POST /verify - Verify digital signature
router.post('/verify', auth.optionalAuth(), async(req, res) => {
    try {
        const { data, signature, keyId } = req.body;
        const keyManager = req.app.locals.keyManager;

        if (!data || !signature) {
            return res.status(400).json({
                error: 'Data and signature fields are required',
                code: 'MISSING_REQUIRED_FIELDS'
            });
        }

        // Convert data to string if it's an object
        const dataString = typeof data === 'string' ? data : JSON.stringify(data);

        // Verify signature
        const result = await keyManager.verify(dataString, signature, keyId);

        // Log the verification operation
        const userInfo = req.user ? (req.user.sub || req.user.service) : 'anonymous';
        console.log(`Signature verification ${result.isValid ? 'succeeded' : 'failed'} for user ${userInfo}`);

        res.json({
            success: true,
            isValid: result.isValid,
            keyId: result.keyId,
            algorithm: result.algorithm,
            timestamp: result.timestamp,
            dataHash: crypto.createHash('sha256').update(dataString).digest('hex'),
            error: result.error || null
        });
    } catch (error) {
        console.error('Verify endpoint error:', error);
        res.status(500).json({
            error: 'Failed to verify signature',
            code: 'SIGNATURE_VERIFICATION_FAILED',
            details: error.message
        });
    }
});

// GET /keys - Get all available keys (admin only)
router.get('/keys', auth.authenticate(), auth.requireAdmin(), async(req, res) => {
    try {
        const keyManager = req.app.locals.keyManager;
        const keys = keyManager.getAllKeys();

        res.json({
            success: true,
            keys: keys,
            currentKeyId: keyManager.getCurrentKeyId(),
            totalKeys: keys.length
        });
    } catch (error) {
        console.error('Get keys endpoint error:', error);
        res.status(500).json({
            error: 'Failed to retrieve keys',
            code: 'KEYS_RETRIEVAL_FAILED',
            details: error.message
        });
    }
});

// GET /keys/current - Get current public key
router.get('/keys/current', async(req, res) => {
    try {
        const keyManager = req.app.locals.keyManager;
        const currentKeyId = keyManager.getCurrentKeyId();
        const publicKey = keyManager.getPublicKey();

        res.json({
            success: true,
            keyId: currentKeyId,
            publicKey: publicKey,
            algorithm: 'ECDSA-SHA256',
            curve: 'secp256k1'
        });
    } catch (error) {
        console.error('Get current key endpoint error:', error);
        res.status(500).json({
            error: 'Failed to retrieve current key',
            code: 'CURRENT_KEY_RETRIEVAL_FAILED',
            details: error.message
        });
    }
});

// GET /keys/:keyId - Get specific public key
router.get('/keys/:keyId', async(req, res) => {
    try {
        const { keyId } = req.params;
        const keyManager = req.app.locals.keyManager;
        const publicKey = keyManager.getPublicKey(keyId);

        res.json({
            success: true,
            keyId: keyId,
            publicKey: publicKey,
            algorithm: 'ECDSA-SHA256',
            curve: 'secp256k1'
        });
    } catch (error) {
        console.error('Get key endpoint error:', error);
        res.status(404).json({
            error: 'Key not found',
            code: 'KEY_NOT_FOUND',
            details: error.message
        });
    }
});

// POST /keys/rotate - Rotate to a new key (admin only)
router.post('/keys/rotate', auth.authenticate(), auth.requireAdmin(), async(req, res) => {
    try {
        const keyManager = req.app.locals.keyManager;
        const newKey = await keyManager.rotateKey();

        console.log(`Key rotated by admin user ${req.user.sub || req.user.service}`);

        res.json({
            success: true,
            message: 'Key rotation completed successfully',
            newKeyId: newKey.keyId,
            newPublicKey: newKey.publicKey,
            previousKeyId: keyManager.keys.size > 1 ? Array.from(keyManager.keys.keys()).find(id => id !== newKey.keyId) : null,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Key rotation endpoint error:', error);
        res.status(500).json({
            error: 'Failed to rotate key',
            code: 'KEY_ROTATION_FAILED',
            details: error.message
        });
    }
});

// DELETE /keys/:keyId - Delete a specific key (admin only)
router.delete('/keys/:keyId', auth.authenticate(), auth.requireAdmin(), async(req, res) => {
    try {
        const { keyId } = req.params;
        const keyManager = req.app.locals.keyManager;
        await keyManager.deleteKey(keyId);

        console.log(`Key ${keyId} deleted by admin user ${req.user.sub || req.user.service}`);

        res.json({
            success: true,
            message: `Key ${keyId} deleted successfully`,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Delete key endpoint error:', error);
        let statusCode = 500;
        if (error.message.includes('not found')) {
            statusCode = 404;
        } else if (error.message.includes('current active key')) {
            statusCode = 400;
        }

        res.status(statusCode).json({
            error: 'Failed to delete key',
            code: 'KEY_DELETION_FAILED',
            details: error.message
        });
    }
});

// POST /auth/token - Generate JWT token for testing
router.post('/auth/token', async(req, res) => {
    try {
        const { username, role = 'user', permissions = [] } = req.body;

        if (!username) {
            return res.status(400).json({
                error: 'Username is required',
                code: 'MISSING_USERNAME'
            });
        }

        const payload = {
            sub: username,
            role: role,
            permissions: permissions,
            iat: Math.floor(Date.now() / 1000)
        };

        const token = auth.generateToken(payload);

        res.json({
            success: true,
            token: token,
            expiresIn: process.env.JWT_EXPIRY || '24h',
            user: {
                username: username,
                role: role,
                permissions: permissions
            }
        });
    } catch (error) {
        console.error('Token generation endpoint error:', error);
        res.status(500).json({
            error: 'Failed to generate token',
            code: 'TOKEN_GENERATION_FAILED',
            details: error.message
        });
    }
});

// POST /auth/api-key - Generate API key for service-to-service communication
router.post('/auth/api-key', auth.authenticate(), auth.requireAdmin(), async(req, res) => {
    try {
        const { serviceName, permissions = ['sign', 'verify'] } = req.body;

        if (!serviceName) {
            return res.status(400).json({
                error: 'Service name is required',
                code: 'MISSING_SERVICE_NAME'
            });
        }

        const apiKey = auth.generateApiKey(serviceName, permissions);

        console.log(`API key generated for service ${serviceName} by admin user ${req.user.sub || req.user.service}`);

        res.json({
            success: true,
            apiKey: apiKey,
            serviceName: serviceName,
            permissions: permissions,
            expiresIn: process.env.JWT_EXPIRY || '24h',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('API key generation endpoint error:', error);
        res.status(500).json({
            error: 'Failed to generate API key',
            code: 'API_KEY_GENERATION_FAILED',
            details: error.message
        });
    }
});

module.exports = router;