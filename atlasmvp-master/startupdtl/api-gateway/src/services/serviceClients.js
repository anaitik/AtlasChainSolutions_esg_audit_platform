const axios = require('axios');

// Service URLs from environment
const SERVICES = {
    schemaMapper: process.env.SCHEMA_MAPPER_URL || 'http://localhost:3001',
    dataValidator: process.env.DATA_VALIDATOR_URL || 'http://localhost:5000',
    hashAnchor: process.env.HASH_ANCHOR_URL || 'http://localhost:8080',
    reportingEngine: process.env.REPORTING_ENGINE_URL || 'http://localhost:8000',
    paymentAutomator: process.env.PAYMENT_AUTOMATOR_URL || 'http://localhost:7000',
    atlasERPConnector: process.env.ATLAS_ERP_CONNECTOR_URL || 'http://localhost:3000'
};

// Create axios instances for each service
const schemaMapperClient = axios.create({
    baseURL: SERVICES.schemaMapper,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json'
    }
});

const dataValidatorClient = axios.create({
    baseURL: SERVICES.dataValidator,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json'
    }
});

const hashAnchorClient = axios.create({
    baseURL: SERVICES.hashAnchor,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json'
    }
});

const reportingEngineClient = axios.create({
    baseURL: SERVICES.reportingEngine,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json'
    }
});

const paymentAutomatorClient = axios.create({
    baseURL: SERVICES.paymentAutomator,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json'
    }
});

const atlasERPConnectorClient = axios.create({
    baseURL: SERVICES.atlasERPConnector,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json'
    }
});

/**
 * Schema Mapper Service Client
 */
class SchemaMapperClient {
    async getSchema(schemaType) {
        try {
            const response = await schemaMapperClient.get(`/api/schema/${schemaType}`);
            return response.data;
        } catch (error) {
            throw new Error(`Schema Mapper service error: ${error.message}`);
        }
    }

    async mapData(data, mappingRules, format = 'json') {
        try {
            const response = await schemaMapperClient.post('/api/map', {
                data,
                mapping_rules: mappingRules,
                format
            });
            return response.data;
        } catch (error) {
            throw new Error(`Schema Mapper service error: ${error.message}`);
        }
    }

    async validateData(data) {
        try {
            const response = await schemaMapperClient.post('/api/validate', {
                data
            });
            return response.data;
        } catch (error) {
            throw new Error(`Schema Mapper service error: ${error.message}`);
        }
    }

    async healthCheck() {
        try {
            const response = await schemaMapperClient.get('/api/health');
            return response.data;
        } catch (error) {
            throw new Error(`Schema Mapper service error: ${error.message}`);
        }
    }
}

/**
 * Data Validator Service Client
 */
class DataValidatorClient {
    async validateRecord(record) {
        try {
            // Since the data validator is a Python service, we'll simulate the validation
            // In a real implementation, you'd make an HTTP call to the Python service
            const validationResult = {
                record_id: record.record_id || 'unknown',
                score: Math.floor(Math.random() * 100), // Simulated score
                status: 'good',
                details: {
                    completeness_score: Math.floor(Math.random() * 100),
                    consistency_score: Math.floor(Math.random() * 100),
                    source_reputation_score: Math.floor(Math.random() * 100),
                    weights: {
                        completeness: 0.4,
                        consistency: 0.4,
                        source_reputation: 0.2
                    },
                    validation_timestamp: new Date().toISOString()
                }
            };

            return validationResult;
        } catch (error) {
            throw new Error(`Data Validator service error: ${error.message}`);
        }
    }

    async validateBatch(records) {
        try {
            const results = [];
            for (const record of records) {
                const result = await this.validateRecord(record);
                results.push(result);
            }
            return results;
        } catch (error) {
            throw new Error(`Data Validator service error: ${error.message}`);
        }
    }
}

/**
 * Hash Anchor Service Client
 */
class HashAnchorClient {
    async anchorESGRecord(recordId, companyId, data) {
        try {
            const response = await hashAnchorClient.post('/anchor', {
                record_id: recordId,
                company_id: companyId,
                data: data
            });
            return response.data;
        } catch (error) {
            throw new Error(`Hash Anchor service error: ${error.message}`);
        }
    }

    async getAnchoredRecord(hash) {
        try {
            const response = await hashAnchorClient.get(`/anchor/${hash}`);
            return response.data;
        } catch (error) {
            throw new Error(`Hash Anchor service error: ${error.message}`);
        }
    }

    async getAnchoredRecordsByCompany(companyId) {
        try {
            const response = await hashAnchorClient.get(`/anchor/company/${companyId}`);
            return response.data;
        } catch (error) {
            throw new Error(`Hash Anchor service error: ${error.message}`);
        }
    }

    async healthCheck() {
        try {
            const response = await hashAnchorClient.get('/health');
            return response.data;
        } catch (error) {
            throw new Error(`Hash Anchor service error: ${error.message}`);
        }
    }
}

/**
 * Reporting Engine Service Client
 */
class ReportingEngineClient {
    async getCompanies(skip = 0, limit = 100) {
        try {
            const response = await reportingEngineClient.get('/companies', {
                params: { skip, limit }
            });
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async getCompany(id) {
        try {
            const response = await reportingEngineClient.get(`/companies/${id}`);
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async createCompany(companyData) {
        try {
            const response = await reportingEngineClient.post('/companies', companyData);
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async getESGData(companyId, reportingPeriod, skip = 0, limit = 100) {
        try {
            const params = { skip, limit };
            if (companyId) params.company_id = companyId;
            if (reportingPeriod) params.reporting_period = reportingPeriod;

            const response = await reportingEngineClient.get('/esg-data', { params });
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async getESGDataById(id) {
        try {
            const response = await reportingEngineClient.get(`/esg-data/${id}`);
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async createESGData(esgData) {
        try {
            const response = await reportingEngineClient.post('/esg-data', esgData);
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async generateReport(reportRequest) {
        try {
            const response = await reportingEngineClient.post('/reports/generate', reportRequest);
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async getReports(companyId, templateType, fileFormat, skip = 0, limit = 100) {
        try {
            const params = { skip, limit };
            if (companyId) params.company_id = companyId;
            if (templateType) params.template_type = templateType;
            if (fileFormat) params.file_format = fileFormat;

            const response = await reportingEngineClient.get('/reports', { params });
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async getReport(id) {
        try {
            const response = await reportingEngineClient.get(`/reports/${id}`);
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async deleteReport(id) {
        try {
            const response = await reportingEngineClient.delete(`/reports/${id}`);
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async getProcessedESGData(companyId, reportingPeriod, templateType) {
        try {
            const response = await reportingEngineClient.get(`/analysis/${companyId}/processed`, {
                params: { reporting_period: reportingPeriod, template_type: templateType }
            });
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async getESGTrends(companyId, periods = 4) {
        try {
            const response = await reportingEngineClient.get(`/analysis/${companyId}/trends`, {
                params: { periods }
            });
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async getVersionHistory(companyId, templateType) {
        try {
            const params = {};
            if (templateType) params.template_type = templateType;

            const response = await reportingEngineClient.get(`/versioning/${companyId}/history`, { params });
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async getLatestVersion(companyId, templateType) {
        try {
            const response = await reportingEngineClient.get(`/versioning/${companyId}/latest`, {
                params: { template_type: templateType }
            });
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async getNextVersion(companyId, templateType) {
        try {
            const response = await reportingEngineClient.get(`/versioning/${companyId}/next`, {
                params: { template_type: templateType }
            });
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async getVersionStatistics(companyId) {
        try {
            const response = await reportingEngineClient.get(`/versioning/${companyId}/statistics`);
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async cleanupOldVersions(companyId, keepVersions = 5) {
        try {
            const response = await reportingEngineClient.post(`/versioning/${companyId}/cleanup`, {
                keep_versions: keepVersions
            });
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async createAudit(auditData) {
        try {
            const response = await reportingEngineClient.post('/audits', auditData);
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async getAudits(filters = {}) {
        try {
            const response = await reportingEngineClient.get('/audits', { params: filters });
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async getAudit(auditId) {
        try {
            const response = await reportingEngineClient.get(`/audits/${auditId}`);
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async updateAudit(auditId, updateData) {
        try {
            const response = await reportingEngineClient.patch(`/audits/${auditId}`, updateData);
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async markAuditPassed(auditId, auditScore, auditorName, auditNotes) {
        try {
            const response = await reportingEngineClient.post(`/audits/${auditId}/mark_passed`, {
                audit_score: auditScore,
                auditor_name: auditorName,
                audit_notes: auditNotes
            });
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async getWebhookStatus() {
        try {
            const response = await reportingEngineClient.get('/webhooks/status');
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }

    async healthCheck() {
        try {
            const response = await reportingEngineClient.get('/health');
            return response.data;
        } catch (error) {
            throw new Error(`Reporting Engine service error: ${error.message}`);
        }
    }
}

/**
 * Payment Automator Service Client
 */
class PaymentAutomatorClient {
    async processPayment(paymentData) {
        try {
            const response = await paymentAutomatorClient.post('/webhook/audit_passed', paymentData);
            return response.data;
        } catch (error) {
            throw new Error(`Payment Automator service error: ${error.message}`);
        }
    }

    async getPaymentStatus(paymentId) {
        try {
            const response = await paymentAutomatorClient.get(`/payments/${paymentId}/status`);
            return response.data;
        } catch (error) {
            throw new Error(`Payment Automator service error: ${error.message}`);
        }
    }

    async testPayment(testData) {
        try {
            const response = await paymentAutomatorClient.post('/test', testData);
            return response.data;
        } catch (error) {
            throw new Error(`Payment Automator service error: ${error.message}`);
        }
    }

    async healthCheck() {
        try {
            const response = await paymentAutomatorClient.get('/health');
            return response.data;
        } catch (error) {
            throw new Error(`Payment Automator service error: ${error.message}`);
        }
    }
}

/**
 * Atlas ERP Connector Service Client
 */
class AtlasERPConnectorClient {
    async processData(data) {
        try {
            const response = await atlasERPConnectorClient.post('/api/process', data);
            return response.data;
        } catch (error) {
            throw new Error(`Atlas ERP Connector service error: ${error.message}`);
        }
    }

    async processInvoice(invoiceData) {
        try {
            const response = await atlasERPConnectorClient.post('/api/invoices/process', invoiceData);
            return response.data;
        } catch (error) {
            throw new Error(`Atlas ERP Connector service error: ${error.message}`);
        }
    }

    async processPurchaseOrder(poData) {
        try {
            const response = await atlasERPConnectorClient.post('/api/purchase-orders/process', poData);
            return response.data;
        } catch (error) {
            throw new Error(`Atlas ERP Connector service error: ${error.message}`);
        }
    }

    async processEmissions(emissionsData) {
        try {
            const response = await atlasERPConnectorClient.post('/api/emissions/process', emissionsData);
            return response.data;
        } catch (error) {
            throw new Error(`Atlas ERP Connector service error: ${error.message}`);
        }
    }

    async getConnectors() {
        try {
            const response = await atlasERPConnectorClient.get('/api/connectors');
            return response.data;
        } catch (error) {
            throw new Error(`Atlas ERP Connector service error: ${error.message}`);
        }
    }

    async testIntegration() {
        try {
            const response = await atlasERPConnectorClient.get('/api/integration/health');
            return response.data;
        } catch (error) {
            throw new Error(`Atlas ERP Connector service error: ${error.message}`);
        }
    }

    async healthCheck() {
        try {
            const response = await atlasERPConnectorClient.get('/health');
            return response.data;
        } catch (error) {
            throw new Error(`Atlas ERP Connector service error: ${error.message}`);
        }
    }
}

// Create service instances
const schemaMapperService = new SchemaMapperClient();
const dataValidatorService = new DataValidatorClient();
const hashAnchorService = new HashAnchorClient();
const reportingEngineService = new ReportingEngineClient();
const paymentAutomatorService = new PaymentAutomatorClient();
const atlasERPConnectorService = new AtlasERPConnectorClient();

module.exports = {
    schemaMapperService,
    dataValidatorService,
    hashAnchorService,
    reportingEngineService,
    paymentAutomatorService,
    atlasERPConnectorService
};