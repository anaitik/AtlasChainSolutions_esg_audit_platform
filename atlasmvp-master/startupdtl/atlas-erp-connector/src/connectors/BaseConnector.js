const { EventEmitter } = require('events');
const logger = require('../utils/logger');

/**
 * Base connector class that defines the interface for all ERP system connectors
 * All specific connectors (Odoo, Datev, etc.) should extend this class
 */
class BaseConnector extends EventEmitter {
    constructor(config) {
        super();
        this.config = config;
        this.isConnected = false;
        this.name = this.constructor.name;
    }

    /**
     * Initialize the connector and establish connection to the external system
     * @returns {Promise<boolean>} - True if connection successful
     */
    async connect() {
        throw new Error(`connect() method must be implemented by ${this.name}`);
    }

    /**
     * Disconnect from the external system
     * @returns {Promise<boolean>} - True if disconnection successful
     */
    async disconnect() {
        throw new Error(`disconnect() method must be implemented by ${this.name}`);
    }

    /**
     * Test the connection to the external system
     * @returns {Promise<boolean>} - True if connection is healthy
     */
    async testConnection() {
        throw new Error(`testConnection() method must be implemented by ${this.name}`);
    }

    /**
     * Fetch invoices from the external system
     * @param {Object} filters - Optional filters for the query
     * @returns {Promise<Array>} - Array of invoice data
     */
    async fetchInvoices(filters = {}) {
        throw new Error(`fetchInvoices() method must be implemented by ${this.name}`);
    }

    /**
     * Fetch purchase orders from the external system
     * @param {Object} filters - Optional filters for the query
     * @returns {Promise<Array>} - Array of purchase order data
     */
    async fetchPurchaseOrders(filters = {}) {
        throw new Error(`fetchPurchaseOrders() method must be implemented by ${this.name}`);
    }

    /**
     * Fetch emissions data from the external system
     * @param {Object} filters - Optional filters for the query
     * @returns {Promise<Array>} - Array of emissions data
     */
    async fetchEmissions(filters = {}) {
        throw new Error(`fetchEmissions() method must be implemented by ${this.name}`);
    }

    /**
     * Send/receive data to/from the external system
     * @param {string} endpoint - The API endpoint
     * @param {Object} data - Data to send
     * @param {string} method - HTTP method (GET, POST, PUT, DELETE)
     * @returns {Promise<Object>} - Response data
     */
    async sendData(endpoint, data = null, method = 'GET') {
        throw new Error(`sendData() method must be implemented by ${this.name}`);
    }

    /**
     * Normalize external system data to unified schema
     * @param {Object} rawData - Raw data from external system
     * @param {string} dataType - Type of data (invoice, purchase_order, emission_record)
     * @returns {Object} - Normalized data
     */
    normalizeData(rawData, dataType) {
        throw new Error(`normalizeData() method must be implemented by ${this.name}`);
    }

    /**
     * Validate configuration
     * @param {Object} config - Configuration object
     * @returns {boolean} - True if configuration is valid
     */
    validateConfig(config) {
        throw new Error(`validateConfig() method must be implemented by ${this.name}`);
    }

    /**
     * Get connector status information
     * @returns {Object} - Status information
     */
    getStatus() {
        return {
            name: this.name,
            isConnected: this.isConnected,
            config: {
                ...this.config,
                // Hide sensitive information
                password: this.config.password ? '***' : undefined,
                apiKey: this.config.apiKey ? '***' : undefined,
                token: this.config.token ? '***' : undefined
            },
            lastActivity: this.lastActivity || null
        };
    }

    /**
     * Update last activity timestamp
     */
    updateActivity() {
        this.lastActivity = new Date().toISOString();
    }

    /**
     * Emit error event with standardized format
     * @param {Error} error - Error object
     * @param {string} operation - Operation that failed
     */
    emitError(error, operation) {
        const errorInfo = {
            connector: this.name,
            operation,
            error: error.message,
            timestamp: new Date().toISOString()
        };

        logger.error('Connector error:', errorInfo);
        this.emit('error', errorInfo);
    }

    /**
     * Emit success event with standardized format
     * @param {string} operation - Operation that succeeded
     * @param {Object} data - Optional data
     */
    emitSuccess(operation, data = null) {
        const successInfo = {
            connector: this.name,
            operation,
            data,
            timestamp: new Date().toISOString()
        };

        logger.info('Connector success:', successInfo);
        this.emit('success', successInfo);
    }
}

module.exports = BaseConnector;