const OdooConnector = require('../connectors/OdooConnector');
const DatevConnector = require('../connectors/DatevConnector');
const { loadConfig, getDefaultConfig } = require('../config/connectorConfig');
const logger = require('../utils/logger');

/**
 * Connector Manager Service
 * Manages all ERP system connectors and their lifecycle
 */
class ConnectorManager {
    constructor() {
        this.connectors = new Map();
        this.config = null;
        this.isInitialized = false;
    }

    /**
     * Initialize the connector manager with configuration
     * @param {Object} config - Configuration object
     */
    async initialize(config = null) {
        try {
            if (!config) {
                config = getDefaultConfig();
            }

            this.config = loadConfig(config);
            await this.createConnectors();
            this.isInitialized = true;

            logger.info('Connector manager initialized successfully');
        } catch (error) {
            logger.error('Failed to initialize connector manager:', error);
            throw error;
        }
    }

    /**
     * Create and initialize all configured connectors
     */
    async createConnectors() {
        for (const connectorConfig of this.config.connectors) {
            if (!connectorConfig.enabled) {
                logger.info(`Skipping disabled connector: ${connectorConfig.name}`);
                continue;
            }

            try {
                const connector = this.createConnector(connectorConfig);
                this.connectors.set(connectorConfig.name, connector);

                // Set up event listeners
                this.setupConnectorEvents(connector);

                logger.info(`Created connector: ${connectorConfig.name} (${connectorConfig.type})`);
            } catch (error) {
                logger.error(`Failed to create connector ${connectorConfig.name}:`, error);
                // Continue with other connectors even if one fails
            }
        }
    }

    /**
     * Create a connector instance based on configuration
     * @param {Object} config - Connector configuration
     * @returns {BaseConnector} - Connector instance
     */
    createConnector(config) {
        switch (config.type) {
            case 'odoo':
                return new OdooConnector(config);
            case 'datev':
                return new DatevConnector(config);
            default:
                throw new Error(`Unknown connector type: ${config.type}`);
        }
    }

    /**
     * Set up event listeners for a connector
     * @param {BaseConnector} connector - Connector instance
     */
    setupConnectorEvents(connector) {
        connector.on('error', (errorInfo) => {
            logger.error(`Connector ${connector.name} error:`, errorInfo);
        });

        connector.on('success', (successInfo) => {
            logger.info(`Connector ${connector.name} success:`, successInfo);
        });

        connector.on('disconnect', () => {
            logger.warn(`Connector ${connector.name} disconnected`);
        });
    }

    /**
     * Connect all connectors
     */
    async connectAll() {
        const connectionPromises = [];

        for (const [name, connector] of this.connectors) {
            connectionPromises.push(
                this.connectConnector(name, connector)
            );
        }

        const results = await Promise.allSettled(connectionPromises);

        // Log results
        results.forEach((result, index) => {
            const connectorName = Array.from(this.connectors.keys())[index];
            if (result.status === 'fulfilled') {
                logger.info(`Connector ${connectorName} connected successfully`);
            } else {
                logger.error(`Connector ${connectorName} connection failed:`, result.reason);
            }
        });

        return results;
    }

    /**
     * Connect a specific connector
     * @param {string} name - Connector name
     * @param {BaseConnector} connector - Connector instance
     */
    async connectConnector(name, connector) {
        try {
            await connector.connect();
            return { name, success: true };
        } catch (error) {
            logger.error(`Failed to connect ${name}:`, error);
            return { name, success: false, error: error.message };
        }
    }

    /**
     * Disconnect all connectors
     */
    async disconnectAll() {
        const disconnectionPromises = [];

        for (const [name, connector] of this.connectors) {
            disconnectionPromises.push(
                this.disconnectConnector(name, connector)
            );
        }

        const results = await Promise.allSettled(disconnectionPromises);

        // Log results
        results.forEach((result, index) => {
            const connectorName = Array.from(this.connectors.keys())[index];
            if (result.status === 'fulfilled') {
                logger.info(`Connector ${connectorName} disconnected successfully`);
            } else {
                logger.error(`Connector ${connectorName} disconnection failed:`, result.reason);
            }
        });

        return results;
    }

    /**
     * Disconnect a specific connector
     * @param {string} name - Connector name
     * @param {BaseConnector} connector - Connector instance
     */
    async disconnectConnector(name, connector) {
        try {
            await connector.disconnect();
            return { name, success: true };
        } catch (error) {
            logger.error(`Failed to disconnect ${name}:`, error);
            return { name, success: false, error: error.message };
        }
    }

    /**
     * Get all connectors
     * @returns {Map} - Map of connector names to instances
     */
    getConnectors() {
        return this.connectors;
    }

    /**
     * Get a specific connector
     * @param {string} name - Connector name
     * @returns {BaseConnector|null} - Connector instance or null
     */
    getConnector(name) {
        return this.connectors.get(name) || null;
    }

    /**
     * Get connector status for all connectors
     * @returns {Array} - Array of connector status objects
     */
    getConnectorStatuses() {
        const statuses = [];

        for (const [name, connector] of this.connectors) {
            statuses.push(connector.getStatus());
        }

        return statuses;
    }

    /**
     * Test connection for all connectors
     * @returns {Promise<Array>} - Array of connection test results
     */
    async testAllConnections() {
        const testPromises = [];

        for (const [name, connector] of this.connectors) {
            testPromises.push(
                this.testConnectorConnection(name, connector)
            );
        }

        const results = await Promise.allSettled(testPromises);

        return results.map((result, index) => {
            const connectorName = Array.from(this.connectors.keys())[index];
            return {
                name: connectorName,
                success: result.status === 'fulfilled' && result.value,
                error: result.status === 'rejected' ? result.reason.message : null
            };
        });
    }

    /**
     * Test connection for a specific connector
     * @param {string} name - Connector name
     * @param {BaseConnector} connector - Connector instance
     */
    async testConnectorConnection(name, connector) {
        try {
            const isHealthy = await connector.testConnection();
            return isHealthy;
        } catch (error) {
            logger.error(`Connection test failed for ${name}:`, error);
            throw error;
        }
    }

    /**
     * Add a new connector dynamically
     * @param {Object} config - Connector configuration
     * @returns {Promise<BaseConnector>} - Created connector instance
     */
    async addConnector(config) {
        try {
            const connector = this.createConnector(config);
            this.connectors.set(config.name, connector);

            // Set up event listeners
            this.setupConnectorEvents(connector);

            // Connect the new connector
            await connector.connect();

            logger.info(`Added and connected new connector: ${config.name}`);
            return connector;
        } catch (error) {
            logger.error(`Failed to add connector ${config.name}:`, error);
            throw error;
        }
    }

    /**
     * Remove a connector
     * @param {string} name - Connector name
     * @returns {Promise<boolean>} - True if removed successfully
     */
    async removeConnector(name) {
        const connector = this.connectors.get(name);

        if (!connector) {
            logger.warn(`Connector ${name} not found`);
            return false;
        }

        try {
            await connector.disconnect();
            this.connectors.delete(name);
            logger.info(`Removed connector: ${name}`);
            return true;
        } catch (error) {
            logger.error(`Failed to remove connector ${name}:`, error);
            throw error;
        }
    }

    /**
     * Get manager status
     * @returns {Object} - Manager status information
     */
    getStatus() {
        return {
            isInitialized: this.isInitialized,
            connectorCount: this.connectors.size,
            connectors: Array.from(this.connectors.keys()),
            config: this.config ? {
                server: this.config.server,
                logging: this.config.logging,
                data: this.config.data
            } : null
        };
    }

    /**
     * Graceful shutdown
     */
    async shutdown() {
        logger.info('Shutting down connector manager...');

        try {
            await this.disconnectAll();
            this.connectors.clear();
            this.isInitialized = false;
            logger.info('Connector manager shutdown completed');
        } catch (error) {
            logger.error('Error during connector manager shutdown:', error);
            throw error;
        }
    }
}

// Export singleton instance
module.exports = new ConnectorManager();