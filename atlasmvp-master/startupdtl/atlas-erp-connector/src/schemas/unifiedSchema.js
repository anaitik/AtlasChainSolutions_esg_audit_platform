const Joi = require('joi');

/**
 * Unified JSON schema for normalized data from external ERP systems
 * This schema standardizes invoices, purchase orders, and emissions data
 */
const unifiedSchema = Joi.object({
    // Core identifiers
    supplier_id: Joi.string().required().description('Unique identifier for the supplier'),
    invoice_id: Joi.string().required().description('Unique identifier for the invoice/purchase order'),

    // Document type and status
    document_type: Joi.string().valid('invoice', 'purchase_order', 'emission_record').required(),
    status: Joi.string().valid('pending', 'approved', 'rejected', 'paid', 'cancelled').required(),

    // Financial data
    amount: Joi.number().precision(2).min(0).required().description('Total amount in base currency'),
    currency: Joi.string().length(3).uppercase().default('EUR').description('ISO 4217 currency code'),

    // Emissions data (optional for non-emission documents)
    emission_tonnes: Joi.number().precision(4).min(0).when('document_type', {
        is: 'emission_record',
        then: Joi.required(),
        otherwise: Joi.optional()
    }).description('CO2 emissions in tonnes'),

    // Timestamps
    created_at: Joi.date().iso().required().description('Document creation timestamp'),
    updated_at: Joi.date().iso().required().description('Last update timestamp'),
    due_date: Joi.date().iso().optional().description('Payment due date'),

    // Additional metadata
    line_items: Joi.array().items(Joi.object({
        item_id: Joi.string().required(),
        description: Joi.string().required(),
        quantity: Joi.number().min(0).required(),
        unit_price: Joi.number().precision(2).min(0).required(),
        total_price: Joi.number().precision(2).min(0).required(),
        emission_factor: Joi.number().precision(6).min(0).optional().description('Emission factor per unit')
    })).optional().description('Detailed line items'),

    // Source system information
    source_system: Joi.string().required().description('Source ERP system (e.g., odoo, datev)'),
    external_id: Joi.string().required().description('Original ID from source system'),

    // Additional fields for flexibility
    metadata: Joi.object().optional().description('Additional system-specific data'),
    tags: Joi.array().items(Joi.string()).optional().description('Document tags for categorization')
});

/**
 * Schema for validating incoming data from external systems
 */
const externalDataSchema = Joi.object({
    system: Joi.string().valid('odoo', 'datev').required(),
    data: Joi.object().required()
});

/**
 * Schema for API responses
 */
const apiResponseSchema = Joi.object({
    success: Joi.boolean().required(),
    data: Joi.alternatives().try(
        unifiedSchema,
        Joi.array().items(unifiedSchema)
    ).optional(),
    error: Joi.string().optional(),
    message: Joi.string().optional(),
    timestamp: Joi.date().iso().required()
});

module.exports = {
    unifiedSchema,
    externalDataSchema,
    apiResponseSchema
};