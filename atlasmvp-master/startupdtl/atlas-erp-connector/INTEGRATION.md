# Atlas ERP Connector Integration

This document describes the integration between the Atlas ERP Connector, Schema Mapper, and Data Validator services.

## Overview

The integration creates an automated pipeline that:
1. Receives ERP data through the Atlas ERP Connector
2. Automatically calls the Schema Mapper to transform data to ESG schema
3. Forwards the mapped data to the Data Validator for scoring and validation

## Architecture

```
ERP System → Atlas ERP Connector → Schema Mapper → Data Validator
                ↓                      ↓              ↓
            Raw ERP Data         Mapped ESG Data   Validation Results
```

## Services

### 1. Atlas ERP Connector (Port 3000)
- **Role**: Entry point for ERP data, orchestrates the integration pipeline
- **New Endpoints**:
  - `POST /api/process` - Process any data type through the pipeline
  - `POST /api/invoices/process` - Process invoice data specifically
  - `POST /api/purchase-orders/process` - Process purchase order data
  - `POST /api/emissions/process` - Process emissions data
  - `GET /api/integration/health` - Check connectivity to external services

### 2. Schema Mapper (Port 3001)
- **Role**: Transforms raw ERP data to standardized ESG schema
- **Endpoint**: `POST /api/map`
- **Input**: Raw ERP data + optional mapping rules
- **Output**: Mapped ESG-compliant data

### 3. Data Validator (Port 5000)
- **Role**: Validates and scores ESG data (0-100 scale)
- **New REST API**: Flask-based HTTP wrapper around Python validator
- **Endpoints**:
  - `POST /validate` - Validate single record
  - `POST /validate/batch` - Validate multiple records
  - `GET /health` - Health check
  - `GET /ruleset` - Get validation rules

## Configuration

### Environment Variables

#### Atlas ERP Connector
```bash
# Integration Service Configuration
SCHEMA_MAPPER_URL=http://localhost:3001
DATA_VALIDATOR_URL=http://localhost:5000
INTEGRATION_TIMEOUT=30000
```

#### Data Validator API Server
```bash
PORT=5000
HOST=0.0.0.0
DEBUG=false
```

## Usage Examples

### 1. Process Invoice Data

```bash
curl -X POST http://localhost:3000/api/invoices/process \
  -H "Content-Type: application/json" \
  -d '{
    "data": {
      "invoice_id": "INV-2024-001",
      "supplier_name": "Green Energy Corp",
      "amount": 15000.50,
      "currency": "EUR",
      "invoice_date": "2024-01-15"
    },
    "sourceSystem": "odoo"
  }'
```

### 2. Process Emission Data

```bash
curl -X POST http://localhost:3000/api/emissions/process \
  -H "Content-Type: application/json" \
  -d '{
    "data": {
      "record_id": "EM-2024-001",
      "company_name": "Green Energy Corp",
      "carbon_emissions": 150.5,
      "renewable_energy_percentage": 85.2,
      "source": "verified_auditor"
    },
    "sourceSystem": "verified_auditor"
  }'
```

### 3. Generic Data Processing

```bash
curl -X POST http://localhost:3000/api/process \
  -H "Content-Type: application/json" \
  -d '{
    "data": { /* your ERP data */ },
    "dataType": "invoice",
    "sourceSystem": "odoo",
    "mappingRules": { /* optional custom mapping */ }
  }'
```

## Response Format

### Successful Integration Response

```json
{
  "success": true,
  "data": {
    "integrationId": "int_1704067200000_abc123def",
    "success": true,
    "timestamp": "2024-01-01T12:00:00.000Z",
    "source": {
      "system": "odoo",
      "dataType": "invoice",
      "originalData": { /* original ERP data */ }
    },
    "mapping": {
      "success": true,
      "mappedData": { /* ESG-mapped data */ },
      "mappingRules": "default"
    },
    "validation": {
      "record_id": "INV-2024-001",
      "score": 87,
      "status": "good",
      "details": {
        "completeness_score": 90,
        "consistency_score": 85,
        "source_reputation_score": 85,
        "validation_timestamp": "2024-01-01T12:00:00.000Z"
      }
    },
    "pipeline": {
      "steps": ["mapping", "validation"],
      "completed": true
    }
  },
  "message": "Data processed successfully through integration pipeline"
}
```

### Error Response

```json
{
  "success": false,
  "error": "Schema mapping failed: Invalid data format",
  "integrationId": "int_1704067200000_abc123def",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

## Starting the Services

### 1. Start Schema Mapper
```bash
cd schema-mapper
npm install
npm start
```

### 2. Start Data Validator API Server
```bash
cd data-validator
pip install -r requirements.txt
python start_api_server.py
```

### 3. Start Atlas ERP Connector
```bash
cd atlas-erp-connector
npm install
npm start
```

## Testing the Integration

Run the comprehensive integration test:

```bash
cd atlas-erp-connector
node test-integration.js
```

This will test:
- Service health checks
- Connectivity between services
- Complete integration pipeline with sample data
- Error handling

## Error Handling

The integration includes comprehensive error handling:

1. **Service Unavailability**: Falls back to mock validation if data-validator is not available
2. **Mapping Failures**: Returns detailed error information
3. **Validation Failures**: Provides validation error details
4. **Timeout Handling**: Configurable timeouts for external service calls

## Monitoring

### Health Checks

- **ERP Connector**: `GET http://localhost:3000/health`
- **Schema Mapper**: `GET http://localhost:3001/api/health`
- **Data Validator**: `GET http://localhost:5000/health`
- **Integration Health**: `GET http://localhost:3000/api/integration/health`

### Logging

All services include structured logging with:
- Integration IDs for tracing
- Performance metrics
- Error details
- Service connectivity status

## Future Enhancements

1. **Batch Processing**: Support for processing multiple records in a single request
2. **Async Processing**: Queue-based processing for high-volume scenarios
3. **Caching**: Cache mapping rules and validation results
4. **Metrics**: Prometheus metrics for monitoring
5. **Authentication**: API key authentication between services
6. **Rate Limiting**: Protect services from overload




