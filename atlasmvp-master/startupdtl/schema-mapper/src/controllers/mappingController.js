const dataMapper = require('../utils/dataMapper');
const schemaValidator = require('../utils/schemaValidator');

class MappingController {
    async mapData(req, res) {
        try {
            const { data, mapping_rules, format } = req.body;

            if (!data) {
                return res.status(400).json({
                    error: 'Missing required field: data',
                    message: 'Please provide data to map'
                });
            }

            // Validate input data structure
            const inputValidation = schemaValidator.validateInput({ data, mapping_rules });
            if (!inputValidation.valid) {
                return res.status(400).json({
                    error: 'Invalid input data',
                    validation_errors: inputValidation.errors
                });
            }

            let mappedData;

            // Handle different input formats
            if (format === 'csv' || (typeof data === 'string' && data.includes(','))) {
                // Handle CSV data
                mappedData = await dataMapper.mapCSVToESG(data, mapping_rules);
            } else {
                // Handle JSON data
                mappedData = dataMapper.mapJSONToESG(data, mapping_rules);
            }

            // Validate mapped data against ESG schema
            const esgValidation = schemaValidator.validateESG(mappedData);
            if (!esgValidation.valid) {
                return res.status(422).json({
                    error: 'Mapped data does not conform to ESG schema',
                    validation_errors: esgValidation.errors,
                    mapped_data: mappedData
                });
            }

            res.json({
                success: true,
                data: mappedData,
                mapping_rules_used: mapping_rules || 'default',
                validation: {
                    input_valid: true,
                    output_valid: true
                }
            });

        } catch (error) {
            console.error('Mapping error:', error);
            res.status(500).json({
                error: 'Internal server error',
                message: error.message
            });
        }
    }

    async validateData(req, res) {
        try {
            const { data, schema_type = 'esg' } = req.body;

            if (!data) {
                return res.status(400).json({
                    error: 'Missing required field: data',
                    message: 'Please provide data to validate'
                });
            }

            let validation;
            let schema;

            switch (schema_type) {
                case 'esg':
                    validation = schemaValidator.validateESG(data);
                    schema = schemaValidator.getSchema('esg-schema');
                    break;
                case 'input':
                    validation = schemaValidator.validateInput(data);
                    schema = schemaValidator.getSchema('input-schema');
                    break;
                default:
                    return res.status(400).json({
                        error: 'Invalid schema type',
                        message: 'Supported schema types: esg, input'
                    });
            }

            res.json({
                valid: validation.valid,
                schema_type,
                errors: validation.errors,
                schema: schema,
                data_provided: data
            });

        } catch (error) {
            console.error('Validation error:', error);
            res.status(500).json({
                error: 'Internal server error',
                message: error.message
            });
        }
    }

    async getSchema(req, res) {
        try {
            const { schema_type = 'esg' } = req.params;

            let schema;
            switch (schema_type) {
                case 'esg':
                    schema = schemaValidator.getSchema('esg-schema');
                    break;
                case 'input':
                    schema = schemaValidator.getSchema('input-schema');
                    break;
                default:
                    return res.status(400).json({
                        error: 'Invalid schema type',
                        message: 'Supported schema types: esg, input'
                    });
            }

            res.json({
                schema_type,
                schema
            });

        } catch (error) {
            console.error('Schema retrieval error:', error);
            res.status(500).json({
                error: 'Internal server error',
                message: error.message
            });
        }
    }

    async healthCheck(req, res) {
        res.json({
            status: 'healthy',
            service: 'schema-mapper',
            version: '1.0.0',
            timestamp: new Date().toISOString()
        });
    }
}

module.exports = new MappingController();