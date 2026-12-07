const BaseConnector = require('./BaseConnector');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');
const logger = require('../utils/logger');

/**
 * Odoo ERP system connector
 * Handles communication with Odoo instances via XML-RPC API
 */
class OdooConnector extends BaseConnector {
    constructor(config) {
        super(config);
        this.xmlRpcUrl = `${config.baseUrl}/xmlrpc/2`;
        this.commonEndpoint = `${this.xmlRpcUrl}/common`;
        this.objectEndpoint = `${this.xmlRpcUrl}/object`;
        this.uid = null;
    }

    /**
     * Validate Odoo configuration
     */
    validateConfig(config) {
        const required = ['baseUrl', 'database', 'username', 'password'];
        const missing = required.filter(field => !config[field]);

        if (missing.length > 0) {
            throw new Error(`Missing required Odoo configuration: ${missing.join(', ')}`);
        }

        return true;
    }

    /**
     * Connect to Odoo instance
     */
    async connect() {
        try {
            this.validateConfig(this.config);

            // Authenticate with Odoo
            const response = await this.callXmlRpc('common', 'authenticate', [
                this.config.database,
                this.config.username,
                this.config.password,
                {}
            ]);

            if (response && response.data && response.data.result) {
                this.uid = response.data.result;
                this.isConnected = true;
                this.updateActivity();
                this.emitSuccess('connect');
                logger.info(`Connected to Odoo instance: ${this.config.baseUrl}`);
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
     * Disconnect from Odoo
     */
    async disconnect() {
        try {
            this.uid = null;
            this.isConnected = false;
            this.emitSuccess('disconnect');
            logger.info('Disconnected from Odoo');
            return true;
        } catch (error) {
            this.emitError(error, 'disconnect');
            throw error;
        }
    }

    /**
     * Test connection to Odoo
     */
    async testConnection() {
        try {
            if (!this.isConnected) {
                await this.connect();
            }

            // Test by getting version info
            const response = await this.callXmlRpc('common', 'version', []);
            return response && response.data && response.data.result;
        } catch (error) {
            this.emitError(error, 'testConnection');
            return false;
        }
    }

    /**
     * Make XML-RPC call to Odoo
     */
    async callXmlRpc(service, method, params = []) {
        const url = service === 'common' ? this.commonEndpoint : this.objectEndpoint;

        const xmlRpcData = {
            jsonrpc: '2.0',
            method: 'call',
            params: {
                service,
                method,
                args: params
            },
            id: uuidv4()
        };

        try {
            const response = await axios.post(url, xmlRpcData, {
                headers: {
                    'Content-Type': 'application/json'
                },
                timeout: this.config.timeout || 30000
            });

            return response;
        } catch (error) {
            logger.error(`XML-RPC call failed: ${error.message}`);
            throw error;
        }
    }

    /**
     * Search and read records from Odoo
     */
    async searchRead(model, domain = [], fields = [], limit = 100, offset = 0) {
        if (!this.isConnected) {
            await this.connect();
        }

        try {
            const response = await this.callXmlRpc('object', 'execute_kw', [
                this.config.database,
                this.uid,
                this.config.password,
                model,
                'search_read', [domain],
                { fields, limit, offset }
            ]);

            return response.data.result || [];
        } catch (error) {
            this.emitError(error, 'searchRead');
            throw error;
        }
    }

    /**
     * Fetch invoices from Odoo
     */
    async fetchInvoices(filters = {}) {
        try {
            const domain = this.buildDomain('account.move', filters);
            const fields = [
                'id', 'name', 'partner_id', 'amount_total', 'currency_id',
                'date', 'invoice_date', 'invoice_date_due', 'state',
                'invoice_line_ids', 'ref', 'move_type'
            ];

            const invoices = await this.searchRead('account.move', domain, fields);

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
     * Fetch purchase orders from Odoo
     */
    async fetchPurchaseOrders(filters = {}) {
        try {
            const domain = this.buildDomain('purchase.order', filters);
            const fields = [
                'id', 'name', 'partner_id', 'amount_total', 'currency_id',
                'date_order', 'date_planned', 'state', 'order_line',
                'origin', 'partner_ref'
            ];

            const orders = await this.searchRead('purchase.order', domain, fields);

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
     * Fetch emissions data from Odoo (custom model)
     */
    async fetchEmissions(filters = {}) {
        try {
            // Assuming a custom emissions model exists in Odoo
            const domain = this.buildDomain('carbon.emission', filters);
            const fields = [
                'id', 'name', 'partner_id', 'emission_amount', 'unit',
                'date', 'source_document', 'emission_type', 'state'
            ];

            const emissions = await this.searchRead('carbon.emission', domain, fields);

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
     * Build domain for Odoo search
     */
    buildDomain(model, filters) {
        const domain = [];

        if (filters.dateFrom) {
            domain.push(['date', '>=', filters.dateFrom]);
        }

        if (filters.dateTo) {
            domain.push(['date', '<=', filters.dateTo]);
        }

        if (filters.partnerId) {
            domain.push(['partner_id', '=', filters.partnerId]);
        }

        if (filters.state) {
            domain.push(['state', '=', filters.state]);
        }

        if (filters.amountMin) {
            domain.push(['amount_total', '>=', filters.amountMin]);
        }

        if (filters.amountMax) {
            domain.push(['amount_total', '<=', filters.amountMax]);
        }

        return domain;
    }

    /**
     * Normalize Odoo data to unified schema
     */
    normalizeData(rawData, dataType) {
        const baseData = {
            supplier_id: rawData.partner_id ? rawData.partner_id[0].toString() : 'unknown',
            invoice_id: rawData.id.toString(),
            document_type: dataType,
            source_system: 'odoo',
            external_id: rawData.id.toString(),
            created_at: moment(rawData.create_date || rawData.date).toISOString(),
            updated_at: moment(rawData.write_date || rawData.date).toISOString(),
            metadata: {
                odoo_name: rawData.name,
                odoo_state: rawData.state,
                odoo_ref: rawData.ref || rawData.origin
            }
        };

        switch (dataType) {
            case 'invoice':
                return {
                    ...baseData,
                    status: this.mapOdooState(rawData.state),
                    amount: parseFloat(rawData.amount_total || 0),
                    currency: rawData.currency_id ? rawData.currency_id[1] : 'EUR',
                    due_date: rawData.invoice_date_due ? moment(rawData.invoice_date_due).toISOString() : null,
                    line_items: this.normalizeLineItems(rawData.invoice_line_ids)
                };

            case 'purchase_order':
                return {
                    ...baseData,
                    status: this.mapOdooState(rawData.state),
                    amount: parseFloat(rawData.amount_total || 0),
                    currency: rawData.currency_id ? rawData.currency_id[1] : 'EUR',
                    due_date: rawData.date_planned ? moment(rawData.date_planned).toISOString() : null,
                    line_items: this.normalizeLineItems(rawData.order_line)
                };

            case 'emission_record':
                return {
                    ...baseData,
                    status: this.mapOdooState(rawData.state),
                    emission_tonnes: parseFloat(rawData.emission_amount || 0),
                    amount: 0,
                    currency: 'EUR',
                    metadata: {
                        ...baseData.metadata,
                        emission_type: rawData.emission_type,
                        unit: rawData.unit,
                        source_document: rawData.source_document
                    }
                };

            default:
                throw new Error(`Unknown data type: ${dataType}`);
        }
    }

    /**
     * Map Odoo state to unified status
     */
    mapOdooState(odooState) {
        const stateMap = {
            'draft': 'pending',
            'posted': 'approved',
            'paid': 'paid',
            'cancel': 'cancelled',
            'refund': 'cancelled'
        };

        return stateMap[odooState] || 'pending';
    }

    /**
     * Normalize line items from Odoo
     */
    normalizeLineItems(lineItems) {
        if (!lineItems || !Array.isArray(lineItems)) {
            return [];
        }

        // For now, return empty array as line items would require additional API calls
        // In a real implementation, you would fetch detailed line item data
        return [];
    }

    /**
     * Send data to Odoo (create/update records)
     */
    async sendData(endpoint, data, method = 'POST') {
        try {
            if (!this.isConnected) {
                await this.connect();
            }

            // Implementation would depend on the specific Odoo model and operation
            // This is a placeholder for the actual implementation
            throw new Error('sendData method not yet implemented for Odoo');
        } catch (error) {
            this.emitError(error, 'sendData');
            throw error;
        }
    }
}

module.exports = OdooConnector;