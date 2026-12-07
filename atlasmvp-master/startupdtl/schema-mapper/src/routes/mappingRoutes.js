const express = require('express');
const multer = require('multer');
const mappingController = require('../controllers/mappingController');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
    },
    fileFilter: (req, file, cb) => {
        // Accept CSV and JSON files
        if (file.mimetype === 'text/csv' ||
            file.mimetype === 'application/json' ||
            file.originalname.endsWith('.csv') ||
            file.originalname.endsWith('.json')) {
            cb(null, true);
        } else {
            cb(new Error('Only CSV and JSON files are allowed'), false);
        }
    }
});

// Health check endpoint
router.get('/health', mappingController.healthCheck);

// Get schema endpoint
router.get('/schema/:schema_type', mappingController.getSchema);

// Map data endpoint (JSON payload)
router.post('/map', mappingController.mapData);

// Map data endpoint (file upload)
router.post('/map/file', upload.single('file'), async(req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                error: 'No file uploaded',
                message: 'Please upload a CSV or JSON file'
            });
        }

        const fileContent = req.file.buffer.toString('utf8');
        const { mapping_rules } = req.body;
        const format = req.file.originalname.endsWith('.csv') ? 'csv' : 'json';

        let data;
        if (format === 'json') {
            try {
                data = JSON.parse(fileContent);
            } catch (parseError) {
                return res.status(400).json({
                    error: 'Invalid JSON file',
                    message: 'The uploaded file is not valid JSON'
                });
            }
        } else {
            data = fileContent;
        }

        // Create a mock request object for the controller
        const mockReq = {
            body: { data, mapping_rules: mapping_rules ? JSON.parse(mapping_rules) : undefined, format }
        };

        // Create a mock response object
        const mockRes = {
            status: (code) => ({
                json: (data) => res.status(code).json(data)
            }),
            json: (data) => res.json(data)
        };

        await mappingController.mapData(mockReq, mockRes);

    } catch (error) {
        console.error('File upload error:', error);
        res.status(500).json({
            error: 'File processing error',
            message: error.message
        });
    }
});

// Validate data endpoint
router.post('/validate', mappingController.validateData);

module.exports = router;