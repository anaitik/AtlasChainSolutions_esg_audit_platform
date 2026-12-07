#!/usr/bin/env node

/**
 * Integration Test Script for Atlas ERP Connector
 * 
 * This script tests the complete integration flow:
 * 1. ERP Connector receives data
 * 2. Calls schema-mapper /map API
 * 3. Forwards mapped data to data-validator
 * 
 * Usage: node test-integration.js
 */

const axios = require('axios');

// Configuration
const ERP_CONNECTOR_URL = 'http://localhost:3000';
const SCHEMA_MAPPER_URL = 'http://localhost:3001';
const DATA_VALIDATOR_URL = 'http://localhost:5000';

// Test data samples
const testInvoiceData = {
    invoice_id: 'INV-2024-001',
    supplier_name: 'Green Energy Corp',
    amount: 15000.50,
    currency: 'EUR',
    invoice_date: '2024-01-15',
    due_date: '2024-02-15',
    line_items: [{
        description: 'Solar Panel Installation',
        quantity: 10,
        unit_price: 1500.05
    }],
    metadata: {
        source_system: 'odoo',
        external_id: 'ODOO-INV-001'
    }
};

const testEmissionData = {
    record_id: 'EM-2024-001',
    company_name: 'Green Energy Corp',
    carbon_emissions: 150.5,
    renewable_energy_percentage: 85.2,
    employee_satisfaction_score: 4.2,
    diversity_index: 0.78,
    governance_score: 92,
    source: 'verified_auditor',
    reporting_date: '2024-01-15',
    industry: 'renewable_energy'
};

class IntegrationTester {
    constructor() {
        this.results = [];
    }

    async runTests() {
        console.log('🚀 Starting Integration Tests for Atlas ERP Connector');
        console.log('='.repeat(60));

        try {
            // Test 1: Check service health
            await this.testServiceHealth();

            // Test 2: Test schema-mapper connectivity
            await this.testSchemaMapperConnectivity();

            // Test 3: Test data-validator connectivity
            await this.testDataValidatorConnectivity();

            // Test 4: Test complete integration pipeline with invoice data
            await this.testInvoiceIntegration();

            // Test 5: Test complete integration pipeline with emission data
            await this.testEmissionIntegration();

            // Test 6: Test integration health endpoint
            await this.testIntegrationHealth();

            // Print results
            this.printResults();

        } catch (error) {
            console.error('❌ Test suite failed:', error.message);
            process.exit(1);
        }
    }

    async testServiceHealth() {
        console.log('\n📋 Test 1: Service Health Check');

        try {
            const response = await axios.get(`${ERP_CONNECTOR_URL}/health`);
            this.addResult('Service Health', true, 'ERP Connector is healthy', response.data);
        } catch (error) {
            this.addResult('Service Health', false, `ERP Connector health check failed: ${error.message}`);
        }
    }

    async testSchemaMapperConnectivity() {
        console.log('\n📋 Test 2: Schema Mapper Connectivity');

        try {
            const response = await axios.get(`${SCHEMA_MAPPER_URL}/api/health`);
            this.addResult('Schema Mapper', true, 'Schema Mapper is accessible', response.data);
        } catch (error) {
            this.addResult('Schema Mapper', false, `Schema Mapper not accessible: ${error.message}`);
        }
    }

    async testDataValidatorConnectivity() {
        console.log('\n📋 Test 3: Data Validator Connectivity');

        try {
            const response = await axios.get(`${DATA_VALIDATOR_URL}/health`);
            this.addResult('Data Validator', true, 'Data Validator API is accessible', response.data);
        } catch (error) {
            this.addResult('Data Validator', false, `Data Validator API not accessible: ${error.message}`);
        }
    }

    async testInvoiceIntegration() {
        console.log('\n📋 Test 4: Invoice Data Integration Pipeline');

        try {
            const payload = {
                data: testInvoiceData,
                dataType: 'invoice',
                sourceSystem: 'odoo',
                mappingRules: {
                    // Custom mapping rules for invoice to ESG
                    company_name: 'supplier_name',
                    record_id: 'invoice_id'
                }
            };

            const response = await axios.post(`${ERP_CONNECTOR_URL}/api/process`, payload);

            if (response.data.success) {
                const result = response.data.data;
                this.addResult('Invoice Integration', true,
                    `Pipeline completed successfully. Validation score: ${result.validation.score}`, {
                        integrationId: result.integrationId,
                        validationScore: result.validation.score,
                        validationStatus: result.validation.status
                    }
                );
            } else {
                this.addResult('Invoice Integration', false, 'Integration pipeline failed');
            }
        } catch (error) {
            this.addResult('Invoice Integration', false, `Integration failed: ${error.message}`);
        }
    }

    async testEmissionIntegration() {
        console.log('\n📋 Test 5: Emission Data Integration Pipeline');

        try {
            const payload = {
                data: testEmissionData,
                dataType: 'emission_record',
                sourceSystem: 'verified_auditor'
            };

            const response = await axios.post(`${ERP_CONNECTOR_URL}/api/process`, payload);

            if (response.data.success) {
                const result = response.data.data;
                this.addResult('Emission Integration', true,
                    `Pipeline completed successfully. Validation score: ${result.validation.score}`, {
                        integrationId: result.integrationId,
                        validationScore: result.validation.score,
                        validationStatus: result.validation.status
                    }
                );
            } else {
                this.addResult('Emission Integration', false, 'Integration pipeline failed');
            }
        } catch (error) {
            this.addResult('Emission Integration', false, `Integration failed: ${error.message}`);
        }
    }

    async testIntegrationHealth() {
        console.log('\n📋 Test 6: Integration Health Endpoint');

        try {
            const response = await axios.get(`${ERP_CONNECTOR_URL}/api/integration/health`);

            if (response.data.success) {
                const connectivity = response.data.data;
                this.addResult('Integration Health', true,
                    'Integration health check completed',
                    connectivity
                );
            } else {
                this.addResult('Integration Health', false, 'Integration health check failed');
            }
        } catch (error) {
            this.addResult('Integration Health', false, `Health check failed: ${error.message}`);
        }
    }

    addResult(testName, success, message, data = null) {
        const result = {
            test: testName,
            success,
            message,
            data,
            timestamp: new Date().toISOString()
        };

        this.results.push(result);

        const status = success ? '✅' : '❌';
        console.log(`  ${status} ${message}`);

        if (data && typeof data === 'object') {
            console.log(`     Data: ${JSON.stringify(data, null, 2)}`);
        }
    }

    printResults() {
        console.log('\n' + '='.repeat(60));
        console.log('📊 INTEGRATION TEST RESULTS');
        console.log('='.repeat(60));

        const passed = this.results.filter(r => r.success).length;
        const total = this.results.length;

        console.log(`Total Tests: ${total}`);
        console.log(`Passed: ${passed}`);
        console.log(`Failed: ${total - passed}`);
        console.log(`Success Rate: ${((passed / total) * 100).toFixed(1)}%`);

        if (passed === total) {
            console.log('\n🎉 All tests passed! Integration is working correctly.');
        } else {
            console.log('\n⚠️  Some tests failed. Please check the service configurations.');

            console.log('\nFailed Tests:');
            this.results.filter(r => !r.success).forEach(result => {
                console.log(`  ❌ ${result.test}: ${result.message}`);
            });
        }

        console.log('\n📝 Test Summary:');
        this.results.forEach(result => {
            const status = result.success ? '✅' : '❌';
            console.log(`  ${status} ${result.test}`);
        });
    }
}

// Run the tests
if (require.main === module) {
    const tester = new IntegrationTester();
    tester.runTests().catch(error => {
        console.error('Test execution failed:', error);
        process.exit(1);
    });
}

module.exports = IntegrationTester;



