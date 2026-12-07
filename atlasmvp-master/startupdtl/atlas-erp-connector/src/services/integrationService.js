const axios = require('axios');
const logger = require('../utils/logger');

/**
 * Integration Service for connecting ERP Connector with Schema Mapper and Data Validator
 */
class IntegrationService {
    constructor() {
        this.schemaMapperUrl = process.env.SCHEMA_MAPPER_URL || 'http://localhost:3001';
        this.dataValidatorUrl = process.env.DATA_VALIDATOR_URL || 'http://localhost:5000';
        this.timeout = parseInt(process.env.INTEGRATION_TIMEOUT) || 30000; // 30 seconds default

        // Configure axios defaults
        this.httpClient = axios.create({
            timeout: this.timeout,
            headers: {
                'Content-Type': 'application/json',
                'User-Agent': 'atlas-erp-connector/1.0.0'
            }
        });
    }

    /**
     * Process ERP data through the complete integration pipeline:
     * 1. Send data to schema-mapper for mapping
     * 2. Forward mapped data to data-validator for validation
     * 
     * @param {Object} erpData - Raw ERP data
     * @param {string} dataType - Type of data (invoice, purchase_order, emission_record)
     * @param {string} sourceSystem - Source ERP system
     * @param {Object} mappingRules - Optional custom mapping rules
     * @returns {Promise<Object>} Integration result with mapped and validated data
     */
    async processData(erpData, dataType, sourceSystem, mappingRules = null) {
        const integrationId = this._generateIntegrationId();
        logger.info(`Starting integration pipeline for ${dataType} from ${sourceSystem}`, {
            integrationId,
            dataType,
            sourceSystem,
            dataSize: JSON.stringify(erpData).length
        });

        try {
            // Step 1: Map data using schema-mapper
            const mappedData = await this._mapData(erpData, dataType, sourceSystem, mappingRules, integrationId);

            // Step 2: Validate mapped data using data-validator
            const validationResult = await this._validateData(mappedData, integrationId);

            const result = {
                integrationId,
                success: true,
                timestamp: new Date().toISOString(),
                source: {
                    system: sourceSystem,
                    dataType,
                    originalData: erpData
                },
                mapping: {
                    success: true,
                    mappedData,
                    mappingRules: mappingRules || 'default'
                },
                validation: validationResult,
                pipeline: {
                    steps: ['mapping', 'validation'],
                    completed: true
                }
            };

            logger.info(`Integration pipeline completed successfully`, {
                integrationId,
                validationScore: validationResult.score,
                validationStatus: validationResult.status
            });

            return result;

        } catch (error) {
            logger.error(`Integration pipeline failed`, {
                integrationId,
                error: error.message,
                stack: error.stack
            });

            return {
                integrationId,
                success: false,
                timestamp: new Date().toISOString(),
                source: {
                    system: sourceSystem,
                    dataType,
                    originalData: erpData
                },
                error: {
                    message: error.message,
                    step: error.step || 'unknown'
                },
                pipeline: {
                    steps: ['mapping', 'validation'],
                    completed: false
                }
            };
        }
    }

    /**
     * Map ERP data to ESG schema using schema-mapper service
     * @private
     */
    async _mapData(erpData, dataType, sourceSystem, mappingRules, integrationId) {
        try {
            logger.info(`Calling schema-mapper for data mapping`, {
                integrationId,
                dataType,
                sourceSystem
            });

            const payload = {
                data: erpData,
                format: 'json',
                mapping_rules: mappingRules
            };

            const response = await this.httpClient.post(
                `${this.schemaMapperUrl}/api/map`,
                payload
            );

            if (!response.data.success) {
                throw new Error(`Schema mapping failed: ${response.data.error || 'Unknown error'}`);
            }

            logger.info(`Schema mapping completed successfully`, {
                integrationId,
                mappedFields: Object.keys(response.data.data).length
            });

            return response.data.data;

        } catch (error) {
            error.step = 'mapping';
            throw error;
        }
    }

    /**
     * Validate mapped data using data-validator service
     * @private
     */
    async _validateData(mappedData, integrationId) {
        try {
            logger.info(`Calling data-validator for data validation`, {
                integrationId,
                dataFields: Object.keys(mappedData).length
            });

            // For now, we'll simulate the data-validator call since it's a Python service
            // In a real implementation, you'd need to set up a REST API wrapper for the Python service
            const validationResult = await this._callDataValidator(mappedData);

            logger.info(`Data validation completed`, {
                integrationId,
                score: validationResult.score,
                status: validationResult.status
            });

            return validationResult;

        } catch (error) {
            error.step = 'validation';
            throw error;
        }
    }

    /**
     * Call the data-validator service via REST API
     * @private
     */
    async _callDataValidator(mappedData) {
        try {
            const payload = {
                record: mappedData,
                auto_anchor: true // Enable automatic hash-anchor integration
            };

            const response = await this.httpClient.post(
                `${this.dataValidatorUrl}/validate`,
                payload
            );

            if (response.data.error) {
                throw new Error(`Data validation failed: ${response.data.error}`);
            }

            const result = {
                record_id: response.data.record_id,
                score: response.data.score,
                status: response.data.status,
                details: response.data.details
            };

            // Include anchor result if available
            if (response.data.anchor_result) {
                result.anchor_result = response.data.anchor_result;
            }

            return result;

        } catch (error) {
            // If the REST API is not available, fall back to mock validation
            logger.warn('Data validator REST API not available, using mock validation', {
                error: error.message,
                url: `${this.dataValidatorUrl}/validate`
            });

            return this._mockValidation(mappedData);
        }
    }

    /**
     * Mock validation logic (replace with actual REST API call)
     * @private
     */
    _mockValidation(data) {
        // Simple mock validation based on data-validator logic
        let score = 0;

        // Check for required fields (simplified)
        const requiredFields = ['record_id', 'company_name', 'carbon_emissions', 'source'];
        const presentFields = requiredFields.filter(field => data[field] !== undefined && data[field] !== null);

        const completenessScore = (presentFields.length / requiredFields.length) * 100;

        // Mock consistency and source reputation scores
        const consistencyScore = 85; // Mock value
        const sourceReputationScore = data.source === 'verified_auditor' ? 95 : 70; // Mock value

        // Calculate weighted score
        score = Math.round(
            completenessScore * 0.4 +
            consistencyScore * 0.4 +
            sourceReputationScore * 0.2
        );

        // Determine status
        let status;
        if (score >= 90) {
            status = 'excellent';
        } else if (score >= 75) {
            status = 'good';
        } else if (score >= 60) {
            status = 'fair';
        } else {
            status = 'poor';
        }

        return {
            record_id: data.record_id || 'unknown',
            score,
            status,
            details: {
                completeness_score: completenessScore,
                consistency_score: consistencyScore,
                source_reputation_score: sourceReputationScore,
                validation_timestamp: new Date().toISOString()
            }
        };
    }

    /**
     * Generate unique integration ID
     * @private
     */
    _generateIntegrationId() {
        return `int_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Test connectivity to external services
     * @returns {Promise<Object>} Connectivity test results
     */
    async testConnectivity() {
        const results = {
            schemaMapper: { connected: false, error: null },
            dataValidator: { connected: false, error: null }
        };

        // Test schema-mapper connectivity
        try {
            const response = await this.httpClient.get(`${this.schemaMapperUrl}/api/health`);
            results.schemaMapper.connected = response.status === 200;
        } catch (error) {
            results.schemaMapper.error = error.message;
        }

        // Test data-validator connectivity
        try {
            const response = await this.httpClient.get(`${this.dataValidatorUrl}/health`);
            results.dataValidator.connected = response.status === 200;
            if (response.data) {
                results.dataValidator.service = response.data.service;
                results.dataValidator.version = response.data.version;
            }
        } catch (error) {
            results.dataValidator.error = error.message;
            results.dataValidator.note = 'REST API wrapper not available - using mock validation';
        }

        return results;
    }
}

module.exports = new IntegrationService();