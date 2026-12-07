const { unifiedSchema } = require('../schemas/unifiedSchema');
const logger = require('../utils/logger');

/**
 * Data normalization service
 * Handles normalization of data from different ERP systems into unified schema
 */
class NormalizationService {
    constructor() {
        this.normalizers = new Map();
        this.registerDefaultNormalizers();
    }

    /**
     * Register default normalizers for different data types
     */
    registerDefaultNormalizers() {
        // Invoice normalizer
        this.normalizers.set('invoice', this.normalizeInvoice.bind(this));

        // Purchase order normalizer
        this.normalizers.set('purchase_order', this.normalizePurchaseOrder.bind(this));

        // Emission record normalizer
        this.normalizers.set('emission_record', this.normalizeEmissionRecord.bind(this));
    }

    /**
     * Normalize data from external system to unified schema
     * @param {Object} rawData - Raw data from external system
     * @param {string} dataType - Type of data (invoice, purchase_order, emission_record)
     * @param {string} sourceSystem - Source system (odoo, datev, etc.)
     * @returns {Object} - Normalized data
     */
    normalize(rawData, dataType, sourceSystem) {
        try {
            if (!this.normalizers.has(dataType)) {
                throw new Error(`No normalizer found for data type: ${dataType}`);
            }

            const normalizer = this.normalizers.get(dataType);
            const normalizedData = normalizer(rawData, sourceSystem);

            // Validate normalized data against schema
            const { error, value } = unifiedSchema.validate(normalizedData);

            if (error) {
                logger.error('Data validation failed:', error.details);
                throw new Error(`Data validation failed: ${error.details.map(d => d.message).join(', ')}`);
            }

            logger.debug(`Successfully normalized ${dataType} from ${sourceSystem}`);
            return value;
        } catch (error) {
            logger.error(`Normalization failed for ${dataType} from ${sourceSystem}:`, error.message);
            throw error;
        }
    }

    /**
     * Normalize invoice data
     */
    normalizeInvoice(rawData, sourceSystem) {
        const baseData = this.extractBaseData(rawData, sourceSystem, 'invoice');

        return {
            ...baseData,
            status: this.normalizeStatus(rawData.status || rawData.state, sourceSystem),
            amount: this.normalizeAmount(rawData.amount || rawData.amount_total),
            currency: this.normalizeCurrency(rawData.currency || rawData.currency_id),
            due_date: this.normalizeDate(rawData.due_date || rawData.invoice_date_due || rawData.dueDate),
            line_items: this.normalizeLineItems(rawData.line_items || rawData.invoice_line_ids || rawData.lineItems)
        };
    }

    /**
     * Normalize purchase order data
     */
    normalizePurchaseOrder(rawData, sourceSystem) {
        const baseData = this.extractBaseData(rawData, sourceSystem, 'purchase_order');

        return {
            ...baseData,
            status: this.normalizeStatus(rawData.status || rawData.state, sourceSystem),
            amount: this.normalizeAmount(rawData.amount || rawData.amount_total),
            currency: this.normalizeCurrency(rawData.currency || rawData.currency_id),
            due_date: this.normalizeDate(rawData.due_date || rawData.date_planned || rawData.expectedDate),
            line_items: this.normalizeLineItems(rawData.line_items || rawData.order_line || rawData.lineItems)
        };
    }

    /**
     * Normalize emission record data
     */
    normalizeEmissionRecord(rawData, sourceSystem) {
        const baseData = this.extractBaseData(rawData, sourceSystem, 'emission_record');

        return {
            ...baseData,
            status: this.normalizeStatus(rawData.status || rawData.state, sourceSystem),
            emission_tonnes: this.normalizeEmissionAmount(rawData.emission_tonnes || rawData.emission_amount || rawData.emissionAmount),
            amount: 0, // Emissions records typically don't have monetary amounts
            currency: 'EUR',
            metadata: {
                ...baseData.metadata,
                emission_type: rawData.emission_type || rawData.emissionType,
                unit: rawData.unit || 'tonnes',
                source_document: rawData.source_document || rawData.sourceDocument,
                emission_factor: rawData.emission_factor || rawData.emissionFactor
            }
        };
    }

    /**
     * Extract base data common to all document types
     */
    extractBaseData(rawData, sourceSystem, documentType) {
        return {
            supplier_id: this.normalizeSupplierId(rawData, sourceSystem),
            invoice_id: this.normalizeDocumentId(rawData, sourceSystem),
            document_type: documentType,
            source_system: sourceSystem,
            external_id: this.normalizeExternalId(rawData, sourceSystem),
            created_at: this.normalizeDate(rawData.created_at || rawData.create_date || rawData.date || rawData.invoiceDate || rawData.orderDate),
            updated_at: this.normalizeDate(rawData.updated_at || rawData.write_date || new Date().toISOString()),
            metadata: this.extractMetadata(rawData, sourceSystem)
        };
    }

    /**
     * Normalize supplier ID
     */
    normalizeSupplierId(rawData, sourceSystem) {
        switch (sourceSystem) {
            case 'odoo':
                return rawData.partner_id ? rawData.partner_id[0].toString() : 'unknown';
            case 'datev':
                return rawData.supplierId || rawData.supplier_id || 'unknown';
            default:
                return rawData.supplier_id || rawData.supplierId || 'unknown';
        }
    }

    /**
     * Normalize document ID
     */
    normalizeDocumentId(rawData, sourceSystem) {
        switch (sourceSystem) {
            case 'odoo':
                return rawData.id.toString();
            case 'datev':
                return rawData.id || rawData.invoiceId || rawData.orderNumber || rawData.emissionId || 'unknown';
            default:
                return rawData.id || rawData.invoice_id || 'unknown';
        }
    }

    /**
     * Normalize external ID
     */
    normalizeExternalId(rawData, sourceSystem) {
        switch (sourceSystem) {
            case 'odoo':
                return rawData.id.toString();
            case 'datev':
                return rawData.id || rawData.invoiceId || rawData.orderNumber || rawData.emissionId || 'unknown';
            default:
                return rawData.id || rawData.external_id || 'unknown';
        }
    }

    /**
     * Normalize status
     */
    normalizeStatus(status, sourceSystem) {
        if (!status) return 'pending';

        const statusMaps = {
            odoo: {
                'draft': 'pending',
                'posted': 'approved',
                'paid': 'paid',
                'cancel': 'cancelled',
                'refund': 'cancelled'
            },
            datev: {
                'pending': 'pending',
                'approved': 'approved',
                'verified': 'approved',
                'received': 'approved',
                'paid': 'paid',
                'cancelled': 'cancelled',
                'rejected': 'rejected'
            }
        };

        const statusMap = statusMaps[sourceSystem] || {};
        return statusMap[status] || 'pending';
    }

    /**
     * Normalize amount
     */
    normalizeAmount(amount) {
        if (typeof amount === 'string') {
            return parseFloat(amount) || 0;
        }
        return parseFloat(amount) || 0;
    }

    /**
     * Normalize emission amount
     */
    normalizeEmissionAmount(amount) {
        if (typeof amount === 'string') {
            return parseFloat(amount) || 0;
        }
        return parseFloat(amount) || 0;
    }

    /**
     * Normalize currency
     */
    normalizeCurrency(currency) {
        if (!currency) return 'EUR';

        if (Array.isArray(currency)) {
            // Handle Odoo format: [id, 'EUR']
            return currency[1] || 'EUR';
        }

        if (typeof currency === 'string') {
            return currency.toUpperCase();
        }

        return 'EUR';
    }

    /**
     * Normalize date
     */
    normalizeDate(date) {
        if (!date) return new Date().toISOString();

        try {
            const dateObj = new Date(date);
            return dateObj.toISOString();
        } catch (error) {
            logger.warn(`Failed to normalize date: ${date}`);
            return new Date().toISOString();
        }
    }

    /**
     * Normalize line items
     */
    normalizeLineItems(lineItems) {
        if (!lineItems || !Array.isArray(lineItems)) {
            return [];
        }

        return lineItems.map(item => {
            if (typeof item === 'number') {
                // Handle Odoo format where line items are just IDs
                return {
                    item_id: item.toString(),
                    description: 'Line item',
                    quantity: 1,
                    unit_price: 0,
                    total_price: 0
                };
            }

            return {
                item_id: item.item_id || item.itemId || item.id || 'unknown',
                description: item.description || item.name || 'Item',
                quantity: parseFloat(item.quantity || 1),
                unit_price: parseFloat(item.unit_price || item.unitPrice || 0),
                total_price: parseFloat(item.total_price || item.totalPrice || 0),
                emission_factor: item.emission_factor || item.emissionFactor
            };
        });
    }

    /**
     * Extract metadata
     */
    extractMetadata(rawData, sourceSystem) {
        const metadata = {};

        switch (sourceSystem) {
            case 'odoo':
                metadata.odoo_name = rawData.name;
                metadata.odoo_state = rawData.state;
                metadata.odoo_ref = rawData.ref || rawData.origin;
                break;
            case 'datev':
                metadata.datev_name = rawData.invoiceNumber || rawData.orderNumber || rawData.emissionId;
                metadata.datev_status = rawData.status;
                metadata.supplier_name = rawData.supplierName;
                break;
            default:
                metadata.raw_data = rawData;
        }

        return metadata;
    }

    /**
     * Batch normalize multiple records
     */
    batchNormalize(records, dataType, sourceSystem) {
        const results = [];
        const errors = [];

        for (let i = 0; i < records.length; i++) {
            try {
                const normalized = this.normalize(records[i], dataType, sourceSystem);
                results.push(normalized);
            } catch (error) {
                errors.push({
                    index: i,
                    error: error.message,
                    rawData: records[i]
                });
            }
        }

        return {
            results,
            errors,
            totalProcessed: records.length,
            successCount: results.length,
            errorCount: errors.length
        };
    }

    /**
     * Register custom normalizer
     */
    registerNormalizer(dataType, normalizer) {
        this.normalizers.set(dataType, normalizer);
        logger.info(`Registered custom normalizer for data type: ${dataType}`);
    }

    /**
     * Get available normalizers
     */
    getAvailableNormalizers() {
        return Array.from(this.normalizers.keys());
    }
}

module.exports = new NormalizationService();