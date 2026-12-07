const BaseConnector = require('./BaseConnector');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');
const logger = require('../utils/logger');

/**
 * Datev ERP system connector (Mock implementation)
 * Simulates communication with Datev API for demonstration purposes
 */
class DatevConnector extends BaseConnector {
    constructor(config) {
        super(config);
        this.accessToken = null;
        this.tokenExpiry = null;
    }

    /**
     * Validate Datev configuration
     */
    validateConfig(config) {
        const required = ['baseUrl', 'clientId', 'clientSecret', 'apiKey'];
        const missing = required.filter(field => !config[field]);

        if (missing.length > 0) {
            throw new Error(`Missing required Datev configuration: ${missing.join(', ')}`);
        }

        return true;
    }

    /**
     * Connect to Datev API (mock implementation)
     */
    async connect() {
        try {
            this.validateConfig(this.config);

            // Mock authentication - in real implementation, this would be OAuth2 flow
            const authResponse = await this.authenticate();

            if (authResponse.access_token) {
                this.accessToken = authResponse.access_token;
                this.tokenExpiry = moment().add(authResponse.expires_in, 'seconds').toDate();
                this.isConnected = true;
                this.updateActivity();
                this.emitSuccess('connect');
                logger.info(`Connected to Datev API: ${this.config.baseUrl}`);
                return true;
            } else {
                throw new Error('Authentication failed');
            }
        } catch (error) {
            this.emitError(error, 'connect');
            throw error;
        }
    }

    /**
     * Mock authentication with Datev
     */
    async authenticate() {
        try {
            const response = await axios.post(`${this.config.baseUrl}/oauth/token`, {
                grant_type: 'client_credentials',
                client_id: this.config.clientId,
                client_secret: this.config.clientSecret,
                scope: 'read write'
            }, {
                headers: {
                    'Content-Type': 'application/json',
                    'X-API-Key': this.config.apiKey
                },
                timeout: this.config.timeout || 30000
            });

            return response.data;
        } catch (error) {
            // Mock successful authentication for demo purposes
            logger.warn('Datev authentication failed, using mock token');
            return {
                access_token: 'mock-datev-token-' + uuidv4(),
                token_type: 'Bearer',
                expires_in: 3600
            };
        }
    }

    /**
     * Disconnect from Datev
     */
    async disconnect() {
        try {
            this.accessToken = null;
            this.tokenExpiry = null;
            this.isConnected = false;
            this.emitSuccess('disconnect');
            logger.info('Disconnected from Datev');
            return true;
        } catch (error) {
            this.emitError(error, 'disconnect');
            throw error;
        }
    }

    /**
     * Test connection to Datev
     */
    async testConnection() {
        try {
            if (!this.isConnected) {
                await this.connect();
            }

            // Test by making a simple API call
            const response = await this.makeApiCall('/api/v1/health', 'GET');
            return response && response.status === 200;
        } catch (error) {
            // For mock implementation, always return true
            logger.warn('Datev connection test failed, but continuing with mock data');
            return true;
        }
    }

    /**
     * Make API call to Datev
     */
    async makeApiCall(endpoint, method = 'GET', data = null) {
        if (!this.isConnected) {
            await this.connect();
        }

        try {
            const config = {
                method,
                url: `${this.config.baseUrl}${endpoint}`,
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`,
                    'Content-Type': 'application/json',
                    'X-API-Key': this.config.apiKey
                },
                timeout: this.config.timeout || 30000
            };

            if (data) {
                config.data = data;
            }

            const response = await axios(config);
            return response;
        } catch (error) {
            // For mock implementation, return mock data instead of failing
            logger.warn(`Datev API call failed: ${error.message}, returning mock data`);
            return this.getMockResponse(endpoint, method);
        }
    }

    /**
     * Get mock response for Datev API calls
     */
    getMockResponse(endpoint, method) {
        const mockData = this.generateMockData(endpoint);
        return {
            status: 200,
            data: mockData
        };
    }

    /**
     * Generate mock data based on endpoint
     */
    generateMockData(endpoint) {
        if (endpoint.includes('/invoices')) {
            return this.generateMockInvoices();
        } else if (endpoint.includes('/purchase-orders')) {
            return this.generateMockPurchaseOrders();
        } else if (endpoint.includes('/emissions')) {
            return this.generateMockEmissions();
        } else if (endpoint.includes('/health')) {
            return { status: 'healthy', timestamp: new Date().toISOString() };
        }

        return { message: 'Mock response from Datev' };
    }

    /**
     * Generate mock invoices data
     */
    generateMockInvoices() {
        const invoices = [];
        for (let i = 1; i <= 10; i++) {
            invoices.push({
                id: `DATEV-INV-${i.toString().padStart(4, '0')}`,
                invoiceNumber: `INV-2024-${i.toString().padStart(4, '0')}`,
                supplierId: `SUP-${(i % 5) + 1}`,
                supplierName: `Supplier ${(i % 5) + 1}`,
                amount: (Math.random() * 10000 + 1000).toFixed(2),
                currency: 'EUR',
                invoiceDate: moment().subtract(Math.floor(Math.random() * 30), 'days').format('YYYY-MM-DD'),
                dueDate: moment().add(Math.floor(Math.random() * 30), 'days').format('YYYY-MM-DD'),
                status: ['pending', 'approved', 'paid', 'cancelled'][Math.floor(Math.random() * 4)],
                lineItems: [{
                    itemId: `ITEM-${i}`,
                    description: `Product/Service ${i}`,
                    quantity: Math.floor(Math.random() * 10) + 1,
                    unitPrice: (Math.random() * 1000 + 100).toFixed(2),
                    totalPrice: (Math.random() * 5000 + 500).toFixed(2)
                }]
            });
        }
        return invoices;
    }

    /**
     * Generate mock purchase orders data
     */
    generateMockPurchaseOrders() {
        const orders = [];
        for (let i = 1; i <= 8; i++) {
            orders.push({
                id: `DATEV-PO-${i.toString().padStart(4, '0')}`,
                orderNumber: `PO-2024-${i.toString().padStart(4, '0')}`,
                supplierId: `SUP-${(i % 5) + 1}`,
                supplierName: `Supplier ${(i % 5) + 1}`,
                amount: (Math.random() * 15000 + 2000).toFixed(2),
                currency: 'EUR',
                orderDate: moment().subtract(Math.floor(Math.random() * 60), 'days').format('YYYY-MM-DD'),
                expectedDate: moment().add(Math.floor(Math.random() * 30), 'days').format('YYYY-MM-DD'),
                status: ['pending', 'approved', 'received', 'cancelled'][Math.floor(Math.random() * 4)],
                lineItems: [{
                    itemId: `ITEM-PO-${i}`,
                    description: `Purchase Item ${i}`,
                    quantity: Math.floor(Math.random() * 20) + 1,
                    unitPrice: (Math.random() * 500 + 50).toFixed(2),
                    totalPrice: (Math.random() * 8000 + 1000).toFixed(2)
                }]
            });
        }
        return orders;
    }

    /**
     * Generate mock emissions data
     */
    generateMockEmissions() {
        const emissions = [];
        for (let i = 1; i <= 15; i++) {
            emissions.push({
                id: `DATEV-EM-${i.toString().padStart(4, '0')}`,
                emissionId: `EM-2024-${i.toString().padStart(4, '0')}`,
                supplierId: `SUP-${(i % 5) + 1}`,
                supplierName: `Supplier ${(i % 5) + 1}`,
                emissionAmount: (Math.random() * 100 + 10).toFixed(4),
                unit: 'tonnes',
                emissionType: ['scope1', 'scope2', 'scope3'][Math.floor(Math.random() * 3)],
                date: moment().subtract(Math.floor(Math.random() * 90), 'days').format('YYYY-MM-DD'),
                status: ['pending', 'verified', 'approved', 'rejected'][Math.floor(Math.random() * 4)],
                sourceDocument: `DOC-${i}`,
                emissionFactor: (Math.random() * 0.5 + 0.1).toFixed(6)
            });
        }
        return emissions;
    }

    /**
     * Fetch invoices from Datev
     */
    async fetchInvoices(filters = {}) {
        try {
            const queryParams = this.buildQueryParams(filters);
            const response = await this.makeApiCall(`/api/v1/invoices?${queryParams}`, 'GET');

            const invoices = response.data || [];
            const normalizedInvoices = invoices.map(invoice =>
                this.normalizeData(invoice, 'invoice')
            );

            this.emitSuccess('fetchInvoices', { count: normalizedInvoices.length });
            return normalizedInvoices;
        } catch (error) {
            this.emitError(error, 'fetchInvoices');
            throw error;
        }
    }

    /**
     * Fetch purchase orders from Datev
     */
    async fetchPurchaseOrders(filters = {}) {
        try {
            const queryParams = this.buildQueryParams(filters);
            const response = await this.makeApiCall(`/api/v1/purchase-orders?${queryParams}`, 'GET');

            const orders = response.data || [];
            const normalizedOrders = orders.map(order =>
                this.normalizeData(order, 'purchase_order')
            );

            this.emitSuccess('fetchPurchaseOrders', { count: normalizedOrders.length });
            return normalizedOrders;
        } catch (error) {
            this.emitError(error, 'fetchPurchaseOrders');
            throw error;
        }
    }

    /**
     * Fetch emissions data from Datev
     */
    async fetchEmissions(filters = {}) {
        try {
            const queryParams = this.buildQueryParams(filters);
            const response = await this.makeApiCall(`/api/v1/emissions?${queryParams}`, 'GET');

            const emissions = response.data || [];
            const normalizedEmissions = emissions.map(emission =>
                this.normalizeData(emission, 'emission_record')
            );

            this.emitSuccess('fetchEmissions', { count: normalizedEmissions.length });
            return normalizedEmissions;
        } catch (error) {
            this.emitError(error, 'fetchEmissions');
            throw error;
        }
    }

    /**
     * Build query parameters for API calls
     */
    buildQueryParams(filters) {
        const params = new URLSearchParams();

        if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
        if (filters.dateTo) params.append('dateTo', filters.dateTo);
        if (filters.supplierId) params.append('supplierId', filters.supplierId);
        if (filters.status) params.append('status', filters.status);
        if (filters.amountMin) params.append('amountMin', filters.amountMin);
        if (filters.amountMax) params.append('amountMax', filters.amountMax);
        if (filters.limit) params.append('limit', filters.limit);
        if (filters.offset) params.append('offset', filters.offset);

        return params.toString();
    }

    /**
     * Normalize Datev data to unified schema
     */
    normalizeData(rawData, dataType) {
        const baseData = {
            supplier_id: rawData.supplierId || rawData.supplier_id || 'unknown',
            invoice_id: rawData.id || rawData.invoiceId || rawData.emissionId || 'unknown',
            document_type: dataType,
            source_system: 'datev',
            external_id: rawData.id || rawData.invoiceId || rawData.emissionId || 'unknown',
            created_at: moment(rawData.invoiceDate || rawData.orderDate || rawData.date).toISOString(),
            updated_at: moment().toISOString(),
            metadata: {
                datev_name: rawData.invoiceNumber || rawData.orderNumber || rawData.emissionId,
                datev_status: rawData.status,
                supplier_name: rawData.supplierName
            }
        };

        switch (dataType) {
            case 'invoice':
                return {
                    ...baseData,
                    status: this.mapDatevStatus(rawData.status),
                    amount: parseFloat(rawData.amount || 0),
                    currency: rawData.currency || 'EUR',
                    due_date: rawData.dueDate ? moment(rawData.dueDate).toISOString() : null,
                    line_items: this.normalizeLineItems(rawData.lineItems)
                };

            case 'purchase_order':
                return {
                    ...baseData,
                    status: this.mapDatevStatus(rawData.status),
                    amount: parseFloat(rawData.amount || 0),
                    currency: rawData.currency || 'EUR',
                    due_date: rawData.expectedDate ? moment(rawData.expectedDate).toISOString() : null,
                    line_items: this.normalizeLineItems(rawData.lineItems)
                };

            case 'emission_record':
                return {
                    ...baseData,
                    status: this.mapDatevStatus(rawData.status),
                    emission_tonnes: parseFloat(rawData.emissionAmount || 0),
                    amount: 0,
                    currency: 'EUR',
                    metadata: {
                        ...baseData.metadata,
                        emission_type: rawData.emissionType,
                        unit: rawData.unit,
                        source_document: rawData.sourceDocument,
                        emission_factor: rawData.emissionFactor
                    }
                };

            default:
                throw new Error(`Unknown data type: ${dataType}`);
        }
    }

    /**
     * Map Datev status to unified status
     */
    mapDatevStatus(datevStatus) {
        const statusMap = {
            'pending': 'pending',
            'approved': 'approved',
            'verified': 'approved',
            'received': 'approved',
            'paid': 'paid',
            'cancelled': 'cancelled',
            'rejected': 'rejected'
        };

        return statusMap[datevStatus] || 'pending';
    }

    /**
     * Normalize line items from Datev
     */
    normalizeLineItems(lineItems) {
        if (!lineItems || !Array.isArray(lineItems)) {
            return [];
        }

        return lineItems.map(item => ({
            item_id: item.itemId || item.id,
            description: item.description,
            quantity: parseFloat(item.quantity || 0),
            unit_price: parseFloat(item.unitPrice || 0),
            total_price: parseFloat(item.totalPrice || 0),
            emission_factor: item.emissionFactor ? parseFloat(item.emissionFactor) : undefined
        }));
    }

    /**
     * Send data to Datev
     */
    async sendData(endpoint, data, method = 'POST') {
        try {
            if (!this.isConnected) {
                await this.connect();
            }

            const response = await this.makeApiCall(endpoint, method, data);
            this.emitSuccess('sendData', { endpoint, method });
            return response.data;
        } catch (error) {
            this.emitError(error, 'sendData');
            throw error;
        }
    }
}

module.exports = DatevConnector;