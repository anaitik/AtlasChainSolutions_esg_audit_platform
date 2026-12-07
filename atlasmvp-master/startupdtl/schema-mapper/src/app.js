const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mappingRoutes = require('./routes/mappingRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
    origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Logging middleware
app.use(morgan('combined'));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Routes
app.use('/api', mappingRoutes);

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        service: 'Schema Mapper',
        version: '1.0.0',
        description: 'A microservice for mapping arbitrary JSON/CSV data to structured ESG schema',
        endpoints: {
            health: 'GET /api/health',
            map: 'POST /api/map',
            mapFile: 'POST /api/map/file',
            validate: 'POST /api/validate',
            schema: 'GET /api/schema/:schema_type'
        }
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        error: 'Not Found',
        message: `Route ${req.originalUrl} not found`
    });
});

// Error handling middleware
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
    console.log(`Schema Mapper service running on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
    console.log(`API documentation: http://localhost:${PORT}/`);
});

module.exports = app;