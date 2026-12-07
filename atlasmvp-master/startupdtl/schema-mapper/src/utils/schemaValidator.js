const Ajv = require('ajv');
const addFormats = require('ajv-formats');
const fs = require('fs');
const path = require('path');

class SchemaValidator {
    constructor() {
        this.ajv = new Ajv({ allErrors: true });
        addFormats(this.ajv);
        this.schemas = {};
        this.loadSchemas();
    }

    loadSchemas() {
        const schemasDir = path.join(__dirname, '../schemas');
        const schemaFiles = ['esg-schema.json', 'input-schema.json'];

        schemaFiles.forEach(file => {
            const schemaPath = path.join(schemasDir, file);
            const schemaName = file.replace('.json', '');
            this.schemas[schemaName] = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
            this.ajv.addSchema(this.schemas[schemaName], schemaName);
        });
    }

    validate(data, schemaName) {
        const validate = this.ajv.getSchema(schemaName);
        if (!validate) {
            throw new Error(`Schema ${schemaName} not found`);
        }

        const valid = validate(data);
        return {
            valid,
            errors: validate.errors || []
        };
    }

    validateESG(data) {
        return this.validate(data, 'esg-schema');
    }

    validateInput(data) {
        return this.validate(data, 'input-schema');
    }

    getSchema(schemaName) {
        return this.schemas[schemaName];
    }
}

module.exports = new SchemaValidator();