const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { graphqlHTTP } = require('express-graphql');
const http = require('http');
const WebSocketService = require('./services/websocketService');
require('dotenv').config();

const { schema } = require('./graphql/schema');
const { resolvers } = require('./graphql/resolvers');
const { authenticateToken, authorizeRoles } = require('./middleware/auth');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/auth');
const healthRoutes = require('./routes/health');
const dataRoutes = require('./routes/data');
const auditRoutes = require('./routes/audit');
const reportsRoutes = require('./routes/reports');
const paymentsRoutes = require('./routes/payments');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 4000;

// Initialize WebSocket service
const wsService = new WebSocketService(server);
global.wsService = wsService; // Make it globally available

// Security middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
        },
    },
}));

// CORS configuration
app.use(cors({
    origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));

// Compression middleware
app.use(compression());

// Logging middleware
app.use(morgan('combined'));

// Rate limiting
const limiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // limit each IP to 100 requests per windowMs
    message: {
        error: 'Too many requests',
        message: 'Too many requests from this IP, please try again later.'
    },
    standardHeaders: true,
    legacyHeaders: false,
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Routes
app.use('/auth', authRoutes);
app.use('/health', healthRoutes);
app.use('/data', dataRoutes);
app.use('/audit', auditRoutes);
app.use('/reports', reportsRoutes);
app.use('/payments', paymentsRoutes);

// GraphQL endpoint with authentication
app.use('/graphql', authenticateToken, graphqlHTTP({
    schema: schema,
    rootValue: resolvers,
    graphiql: process.env.NODE_ENV === 'development',
    context: ({ req }) => ({ user: req.user }),
    customFormatErrorFn: (error) => {
        console.error('GraphQL Error:', error);
        return {
            message: error.message,
            locations: error.locations,
            path: error.path,
            extensions: {
                code: error.extensions ? .code || 'INTERNAL_ERROR',
                timestamp: new Date().toISOString()
            }
        };
    }
}));

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        service: 'ESG Platform API Gateway',
        version: '1.0.0',
        description: 'GraphQL API Gateway aggregating schema-mapper, data-validator, hash-anchor, and reporting-engine services',
        endpoints: {
            graphql: '/graphql',
            auth: '/auth',
            health: '/health',
            data: '/data',
            audit: '/audit',
            reports: '/reports',
            payments: '/payments'
        },
        features: [
            'JWT Authentication',
            'Role-based Access Control (Admin, Supplier, Auditor)',
            'GraphQL API',
            'Service Aggregation',
            'Rate Limiting',
            'Security Headers'
        ]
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
server.listen(PORT, () => {
    console.log(`🚀 API Gateway running on port ${PORT}`);
    console.log(`📊 GraphQL endpoint: http://localhost:${PORT}/graphql`);
    console.log(`🔐 Auth endpoint: http://localhost:${PORT}/auth`);
    console.log(`❤️  Health check: http://localhost:${PORT}/health`);
    console.log(`📖 API documentation: http://localhost:${PORT}/`);
    console.log(`🔌 WebSocket endpoint: ws://localhost:${PORT}`);
});

module.exports = app;