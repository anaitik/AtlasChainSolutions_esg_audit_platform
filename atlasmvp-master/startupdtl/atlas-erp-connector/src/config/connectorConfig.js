const Joi = require('joi');

/**
 * Configuration schema for Odoo connector
 */
const odooConfigSchema = Joi.object({
    name: Joi.string().default('odoo'),
    type: Joi.string().valid('odoo').required(),
    baseUrl: Joi.string().uri().required(),
    database: Joi.string().required(),
    username: Joi.string().required(),
    password: Joi.string().required(),
    apiVersion: Joi.string().default('1.0'),
    timeout: Joi.number().default(30000),
    retryAttempts: Joi.number().default(3),
    retryDelay: Joi.number().default(1000),
    enabled: Joi.boolean().default(true)
});

/**
 * Configuration schema for Datev connector
 */
const datevConfigSchema = Joi.object({
    name: Joi.string().default('datev'),
    type: Joi.string().valid('datev').required(),
    baseUrl: Joi.string().uri().required(),
    clientId: Joi.string().required(),
    clientSecret: Joi.string().required(),
    apiKey: Joi.string().required(),
    timeout: Joi.number().default(30000),
    retryAttempts: Joi.number().default(3),
    retryDelay: Joi.number().default(1000),
    enabled: Joi.boolean().default(true)
});

/**
 * Main configuration schema
 */
const configSchema = Joi.object({
    connectors: Joi.array().items(
        Joi.alternatives().try(odooConfigSchema, datevConfigSchema)
    ).min(1).required(),
    server: Joi.object({
        port: Joi.number().default(3000),
        host: Joi.string().default('localhost'),
        cors: Joi.object({
            origin: Joi.string().default('*'),
            credentials: Joi.boolean().default(true)
        })
    }),
    logging: Joi.object({
        level: Joi.string().valid('error', 'warn', 'info', 'debug').default('info'),
        format: Joi.string().valid('json', 'simple').default('json')
    }),
    data: Joi.object({
        maxRecordsPerRequest: Joi.number().default(1000),
        cacheTimeout: Joi.number().default(300000), // 5 minutes
        enableCaching: Joi.boolean().default(true)
    })
});

/**
 * Load and validate configuration
 * @param {Object} config - Configuration object
 * @returns {Object} - Validated configuration
 */
function loadConfig(config) {
    const { error, value } = configSchema.validate(config, {
        abortEarly: false,
        stripUnknown: true
    });

    if (error) {
        throw new Error(`Configuration validation failed: ${error.details.map(d => d.message).join(', ')}`);
    }

    return value;
}

/**
 * Get default configuration
 * @returns {Object} - Default configuration
 */
function getDefaultConfig() {
    return {
        connectors: [{
                name: 'odoo',
                type: 'odoo',
                baseUrl: process.env.ODOO_BASE_URL || 'http://localhost:8069',
                database: process.env.ODOO_DATABASE || 'odoo',
                username: process.env.ODOO_USERNAME || 'admin',
                password: process.env.ODOO_PASSWORD || 'admin',
                enabled: true
            },
            {
                name: 'datev',
                type: 'datev',
                baseUrl: process.env.DATEV_BASE_URL || 'http://localhost:3001',
                clientId: process.env.DATEV_CLIENT_ID || 'test-client',
                clientSecret: process.env.DATEV_CLIENT_SECRET || 'test-secret',
                apiKey: process.env.DATEV_API_KEY || 'test-api-key',
                enabled: true
            }
        ],
        server: {
            port: process.env.PORT || 3000,
            host: process.env.HOST || 'localhost'
        },
        logging: {
            level: process.env.LOG_LEVEL || 'info',
            format: process.env.LOG_FORMAT || 'json'
        },
        data: {
            maxRecordsPerRequest: parseInt(process.env.MAX_RECORDS_PER_REQUEST) || 1000,
            cacheTimeout: parseInt(process.env.CACHE_TIMEOUT) || 300000,
            enableCaching: process.env.ENABLE_CACHING !== 'false'
        }
    };
}

module.exports = {
    loadConfig,
    getDefaultConfig,
    odooConfigSchema,
    datevConfigSchema,
    configSchema
};