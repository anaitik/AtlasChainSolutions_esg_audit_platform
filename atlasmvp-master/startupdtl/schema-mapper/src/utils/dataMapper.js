const csv = require('csv-parser');
const { Readable } = require('stream');

class DataMapper {
    constructor() {
        this.defaultMappingRules = {
            energy_field: ['energy', 'consumption', 'usage', 'kwh', 'power'],
            emission_field: ['emission', 'co2', 'carbon', 'ghg', 'footprint'],
            supplier_field: ['supplier', 'vendor', 'company', 'organization'],
            date_field: ['date', 'period', 'year', 'month', 'quarter']
        };
    }

    async mapCSVToESG(csvData, mappingRules = {}) {
        return new Promise((resolve, reject) => {
            const results = [];
            const stream = Readable.from(csvData);

            stream
                .pipe(csv())
                .on('data', (row) => {
                    const mappedRow = this.mapRowToESG(row, mappingRules);
                    results.push(mappedRow);
                })
                .on('end', () => {
                    resolve(results);
                })
                .on('error', (error) => {
                    reject(error);
                });
        });
    }

    mapJSONToESG(jsonData, mappingRules = {}) {
        if (Array.isArray(jsonData)) {
            return jsonData.map(item => this.mapRowToESG(item, mappingRules));
        }
        return [this.mapRowToESG(jsonData, mappingRules)];
    }

    mapRowToESG(row, mappingRules = {}) {
        const esgData = {
            energy_use: this.extractEnergyData(row, mappingRules),
            emission_tonnes: this.extractEmissionData(row, mappingRules),
            supplier: this.extractSupplierData(row, mappingRules),
            reporting_period: this.extractReportingPeriod(row, mappingRules)
        };

        return esgData;
    }

    extractEnergyData(row, mappingRules) {
        const energyField = this.findField(row, mappingRules.energy_field || this.defaultMappingRules.energy_field);

        if (!energyField) {
            return { value: 0, unit: 'kWh' };
        }

        const value = this.parseNumericValue(row[energyField]);
        const unit = this.extractUnit(row[energyField]) || 'kWh';
        const source = this.extractEnergySource(row);

        return {
            value,
            unit,
            source
        };
    }

    extractEmissionData(row, mappingRules) {
        const emissionField = this.findField(row, mappingRules.emission_field || this.defaultMappingRules.emission_field);

        if (!emissionField) {
            return { value: 0, type: 'CO2e' };
        }

        const value = this.parseNumericValue(row[emissionField]);
        const type = this.extractEmissionType(row[emissionField]) || 'CO2e';
        const scope = this.extractEmissionScope(row);

        return {
            value,
            type,
            scope
        };
    }

    extractSupplierData(row, mappingRules) {
        const supplierField = this.findField(row, mappingRules.supplier_field || this.defaultMappingRules.supplier_field);

        if (!supplierField) {
            return { name: 'Unknown Supplier' };
        }

        const name = row[supplierField] || 'Unknown Supplier';
        const id = this.extractSupplierId(row);
        const country = this.extractCountry(row);
        const certification = this.extractCertifications(row);

        return {
            name,
            id,
            country,
            certification
        };
    }

    extractReportingPeriod(row, mappingRules) {
        const dateField = this.findField(row, mappingRules.date_field || this.defaultMappingRules.date_field);

        if (!dateField) {
            const currentDate = new Date().toISOString().split('T')[0];
            return {
                start_date: currentDate,
                end_date: currentDate
            };
        }

        const dateValue = row[dateField];
        const { start_date, end_date } = this.parseDateRange(dateValue);
        const fiscal_year = this.extractFiscalYear(dateValue);

        return {
            start_date,
            end_date,
            fiscal_year
        };
    }

    findField(row, fieldNames) {
        for (const fieldName of fieldNames) {
            const foundField = Object.keys(row).find(key =>
                key.toLowerCase().includes(fieldName.toLowerCase())
            );
            if (foundField) {
                return foundField;
            }
        }
        return null;
    }

    parseNumericValue(value) {
        if (typeof value === 'number') return value;
        if (typeof value === 'string') {
            const cleaned = value.replace(/[^\d.-]/g, '');
            const parsed = parseFloat(cleaned);
            return isNaN(parsed) ? 0 : parsed;
        }
        return 0;
    }

    extractUnit(value) {
        if (typeof value === 'string') {
            const unitRegex = /(kwh|mwh|gwh|tj|btu)/i;
            const unitMatch = unitRegex.exec(value);
            return unitMatch ? unitMatch[1].toLowerCase() : null;
        }
        return null;
    }

    extractEnergySource(row) {
        const sourceFields = ['source', 'type', 'fuel', 'renewable'];
        for (const field of sourceFields) {
            const foundField = this.findField(row, [field]);
            if (foundField && row[foundField]) {
                return row[foundField];
            }
        }
        return null;
    }

    extractEmissionType(value) {
        if (typeof value === 'string') {
            const typeRegex = /(co2|co2e|ch4|n2o)/i;
            const typeMatch = typeRegex.exec(value);
            return typeMatch ? typeMatch[1].toUpperCase() : null;
        }
        return null;
    }

    extractEmissionScope(row) {
        const scopeFields = ['scope', 'category'];
        for (const field of scopeFields) {
            const foundField = this.findField(row, [field]);
            if (foundField && row[foundField]) {
                const scope = row[foundField].toString();
                if (['1', '2', '3'].includes(scope)) {
                    return scope;
                }
            }
        }
        return null;
    }

    extractSupplierId(row) {
        const idFields = ['id', 'supplier_id', 'vendor_id'];
        for (const field of idFields) {
            const foundField = this.findField(row, [field]);
            if (foundField && row[foundField]) {
                return row[foundField].toString();
            }
        }
        return null;
    }

    extractCountry(row) {
        const countryFields = ['country', 'nation', 'region'];
        for (const field of countryFields) {
            const foundField = this.findField(row, [field]);
            if (foundField && row[foundField]) {
                return row[foundField];
            }
        }
        return null;
    }

    extractCertifications(row) {
        const certFields = ['certification', 'cert', 'standard'];
        for (const field of certFields) {
            const foundField = this.findField(row, [field]);
            if (foundField && row[foundField]) {
                const certs = row[foundField].toString().split(',').map(c => c.trim());
                return certs.filter(c => c.length > 0);
            }
        }
        return [];
    }

    parseDateRange(dateValue) {
        if (!dateValue) {
            const currentDate = new Date().toISOString().split('T')[0];
            return { start_date: currentDate, end_date: currentDate };
        }

        const dateStr = dateValue.toString();

        // Try to parse as date range (e.g., "2023-01-01 to 2023-12-31")
        const rangeMatch = dateStr.match(/(\d{4}-\d{2}-\d{2})\s*to\s*(\d{4}-\d{2}-\d{2})/i);
        if (rangeMatch) {
            return {
                start_date: rangeMatch[1],
                end_date: rangeMatch[2]
            };
        }

        // Try to parse as single date
        const dateMatch = dateStr.match(/(\d{4}-\d{2}-\d{2})/);
        if (dateMatch) {
            return {
                start_date: dateMatch[1],
                end_date: dateMatch[1]
            };
        }

        // Try to parse as year
        const yearMatch = dateStr.match(/(\d{4})/);
        if (yearMatch) {
            const year = yearMatch[1];
            return {
                start_date: `${year}-01-01`,
                end_date: `${year}-12-31`
            };
        }

        // Default to current date
        const currentDate = new Date().toISOString().split('T')[0];
        return { start_date: currentDate, end_date: currentDate };
    }

    extractFiscalYear(dateValue) {
        if (!dateValue) return null;

        const yearMatch = dateValue.toString().match(/(\d{4})/);
        return yearMatch ? yearMatch[1] : null;
    }
}

module.exports = new DataMapper();