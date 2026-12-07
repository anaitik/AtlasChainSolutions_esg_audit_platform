# Hash Anchor to Reporting Engine Integration

This document describes the integration between the Hash Anchor service and the Reporting Engine, enabling automatic report generation when ESG data is anchored to the blockchain.

## Overview

The integration creates an automated pipeline that:
1. Hash-anchor service anchors ESG data to Hedera Testnet
2. Emits a `proof_created` event upon successful anchoring
3. Reporting Engine receives the event and automatically generates ESG reports
4. Creates company records and ESG data entries in the reporting database

## Architecture

```
ESG Data → Hash Anchor → Hedera Testnet → proof_created Event → Reporting Engine → ESG Reports
    ↓           ↓              ↓              ↓                    ↓              ↓
Validation   On-chain      Transaction    Event Emission      Company/ESG     PDF/CSV
Results      Proof         ID Storage     (HTTP POST)         Data Creation   Reports
```

## Services Integration

### 1. Hash Anchor Service (Port 8080)
- **Enhanced with Event Emission**:
  - Automatically emits `proof_created` events after successful anchoring
  - Event includes all ESG data and metadata
  - Asynchronous event emission (non-blocking)
  - Configurable reporting engine URL

### 2. Reporting Engine (Port 8000)
- **New Event Handling Endpoints**:
  - `POST /events/proof_created` - Handle proof_created events
  - `GET /events/{event_id}/status` - Get event processing status
  - `POST /events/test` - Test event processing
- **Automatic Processing**:
  - Creates company records from ESG data
  - Creates ESG data entries
  - Generates both CSRD and SFDR reports automatically

## Event Schema

### Proof Created Event
```json
{
  "event_type": "proof_created",
  "event_id": "evt_1704067200_abc123",
  "timestamp": "2024-01-01T12:00:00Z",
  "record_id": "anchor_record_id",
  "company_id": "company_identifier",
  "hash": "sha256_hash_of_data",
  "hedera_tx_id": "0.0.123456@1704067200.123456789",
  "block_hash": "block_hash_from_hedera",
  "report_date": "2024-01-15",
  "esg_data": {
    "company_name": "Green Energy Corp",
    "carbon_emissions": 150.5,
    "renewable_energy_percentage": 85.2,
    "employee_satisfaction_score": 4.2,
    "diversity_index": 0.78,
    "governance_score": 92,
    "source": "verified_auditor",
    "industry": "renewable_energy",
    "country": "Germany",
    "isin": "DE0001234567"
  },
  "metadata": {
    "source": "esg_data_validator",
    "validation_score": 87,
    "validation_status": "good",
    "integration_timestamp": "2024-01-01T12:00:00Z"
  },
  "anchor_status": "success",
  "integration_id": "hash_int_1704067200000_1234"
}
```

## Configuration

### Environment Variables

#### Hash Anchor Service
```bash
# Database Configuration
DATABASE_URL=postgres://user:password@localhost:5432/hash_anchor?sslmode=disable

# Hedera Configuration
HEDERA_NETWORK=testnet
HEDERA_ACCOUNT_ID=0.0.123456
HEDERA_PRIVATE_KEY=your_private_key_here
HEDERA_TOPIC_ID=0.0.789012

# Reporting Engine Integration
REPORTING_ENGINE_URL=http://localhost:8000

# Server Configuration
PORT=8080
ENV=development
```

#### Reporting Engine
```bash
# Database Configuration
DATABASE_URL=postgresql://username:password@localhost:5432/esg_reporting
SECRET_KEY=your-secret-key-here
ENVIRONMENT=development
LOG_LEVEL=INFO
REPORT_OUTPUT_DIR=./reports
MAX_FILE_SIZE_MB=50
```

## Database Schema

### Hash Anchor Database
```sql
-- Anchored records table (existing)
CREATE TABLE anchored_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id VARCHAR(255) NOT NULL,
    report_date VARCHAR(50) NOT NULL,
    esg_data JSONB NOT NULL,
    metadata JSONB,
    hash VARCHAR(64) NOT NULL UNIQUE,
    hedera_tx_id VARCHAR(255),
    block_hash VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

### Reporting Engine Database
```sql
-- Companies table
CREATE TABLE companies (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    isin VARCHAR(12) UNIQUE NOT NULL,
    sector VARCHAR(100) NOT NULL,
    country VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ESG data table
CREATE TABLE esg_data (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id),
    reporting_period VARCHAR(20) NOT NULL,
    carbon_footprint FLOAT,
    renewable_energy_ratio FLOAT,
    diversity_ratio FLOAT,
    audit_quality_score FLOAT,
    data_source VARCHAR(100),
    verification_status VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Reports table
CREATE TABLE reports (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id),
    template_type VARCHAR(20) NOT NULL,
    version VARCHAR(20) NOT NULL,
    file_format VARCHAR(10) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size INTEGER,
    status VARCHAR(20) DEFAULT 'generated',
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

## Usage Examples

### 1. Direct Event Testing

```bash
curl -X POST http://localhost:8000/events/proof_created \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "proof_created",
    "event_id": "test_event_001",
    "timestamp": "2024-01-01T12:00:00Z",
    "record_id": "test_record_001",
    "company_id": "test_company_001",
    "hash": "test_hash_123",
    "hedera_tx_id": "test_tx_456",
    "block_hash": "test_block_789",
    "report_date": "2024-01-15",
    "esg_data": {
      "company_name": "Green Energy Corp",
      "carbon_emissions": 150.5,
      "renewable_energy_percentage": 85.2,
      "governance_score": 92
    },
    "metadata": {
      "source": "test",
      "validation_score": 90
    },
    "anchor_status": "success"
  }'
```

### 2. Complete Integration Flow

```bash
# Step 1: Anchor ESG data (triggers automatic event emission)
curl -X POST http://localhost:8080/anchor \
  -H "Content-Type: application/json" \
  -d '{
    "company_id": "green_energy_corp",
    "report_date": "2024-01-15",
    "esg_data": {
      "company_name": "Green Energy Corp",
      "carbon_emissions": 150.5,
      "renewable_energy_percentage": 85.2,
      "employee_satisfaction_score": 4.2,
      "diversity_index": 0.78,
      "governance_score": 92,
      "source": "verified_auditor",
      "industry": "renewable_energy",
      "country": "Germany",
      "isin": "DE0001234567"
    },
    "metadata": {
      "source": "esg_data_validator",
      "validation_score": 87,
      "validation_status": "good"
    }
  }'

# Step 2: Check generated reports (after event processing)
curl http://localhost:8000/reports
```

### 3. Event Status Check

```bash
curl http://localhost:8000/events/test_event_001/status
```

## Integration Flow

### Automatic Flow
1. **ESG Data Anchoring**: ESG data is sent to hash-anchor service
2. **Blockchain Anchoring**: Data is anchored to Hedera Testnet
3. **Event Emission**: `proof_created` event is emitted to reporting engine
4. **Company Creation**: Reporting engine creates or finds company record
5. **ESG Data Storage**: ESG data is stored in reporting engine database
6. **Report Generation**: Both CSRD and SFDR reports are generated automatically
7. **File Storage**: Reports are saved as PDF files

### Event Processing
1. **Event Reception**: Reporting engine receives `proof_created` event
2. **Data Validation**: Event data is validated and parsed
3. **Company Management**: Company is created or found by name/ID
4. **ESG Data Creation**: ESG data record is created with mapped fields
5. **Report Generation**: Reports are generated using existing templates
6. **Database Storage**: All records are stored in reporting engine database

## Error Handling

### Hash Anchor Service
- **Event Emission Failures**: Logged but don't block anchoring process
- **Network Issues**: Graceful degradation with retry logic
- **Invalid Data**: Validation errors are returned to client

### Reporting Engine
- **Event Processing Failures**: Detailed error responses
- **Company Creation Issues**: Fallback to default values
- **Report Generation Failures**: Individual report failures don't stop others
- **Database Errors**: Transaction rollback on failures

### Fallback Mechanisms
- **Service Unavailability**: Events are logged for later processing
- **Partial Failures**: Successful operations are preserved
- **Data Validation**: Invalid data is handled gracefully

## Monitoring and Health Checks

### Health Endpoints
- **Hash Anchor**: `GET http://localhost:8080/health`
- **Reporting Engine**: `GET http://localhost:8000/health`

### Event Monitoring
- **Event Processing Status**: `GET http://localhost:8000/events/{event_id}/status`
- **Test Event Processing**: `POST http://localhost:8000/events/test`

### Logging
- **Event Emission**: Hash anchor logs all event emissions
- **Event Processing**: Reporting engine logs all event processing
- **Error Tracking**: Comprehensive error logging with context

## Testing

### Run Integration Tests
```bash
python test_hash_anchor_reporting_integration.py
```

### Test Coverage
- Service health checks
- Direct event endpoint testing
- Hash anchor with event emission
- Complete integration flow
- Event status retrieval

### Manual Testing
```bash
# Test event processing directly
curl -X POST http://localhost:8000/events/test \
  -H "Content-Type: application/json" \
  -d '{
    "record_id": "manual_test_001",
    "company_id": "manual_test_company",
    "esg_data": {
      "company_name": "Manual Test Company",
      "carbon_emissions": 100.0,
      "renewable_energy_percentage": 50.0
    }
  }'
```

## Security Considerations

### Event Security
- **Event Validation**: All events are validated before processing
- **Data Sanitization**: Input data is sanitized and validated
- **Access Control**: Event endpoints should be protected in production

### Data Privacy
- **ESG Data**: Sensitive ESG data is handled securely
- **Company Information**: Company data is protected
- **Report Files**: Generated reports are stored securely

### Network Security
- **HTTPS**: Use HTTPS in production environments
- **Authentication**: Implement API key authentication
- **Rate Limiting**: Protect against abuse

## Performance Considerations

### Event Processing
- **Asynchronous Processing**: Events are processed asynchronously
- **Batch Processing**: Multiple events can be processed efficiently
- **Error Recovery**: Failed events can be retried

### Report Generation
- **Template Caching**: Report templates are cached for performance
- **File Management**: Old reports are cleaned up automatically
- **Database Optimization**: Proper indexing for fast queries

### Scalability
- **Horizontal Scaling**: Services can be scaled independently
- **Load Balancing**: Multiple instances can handle events
- **Queue Systems**: Future enhancement for high-volume scenarios

## Troubleshooting

### Common Issues

1. **Events Not Being Emitted**
   - Check hash-anchor service logs
   - Verify REPORTING_ENGINE_URL configuration
   - Test network connectivity

2. **Events Not Being Processed**
   - Check reporting engine logs
   - Verify event endpoint accessibility
   - Check database connectivity

3. **Reports Not Being Generated**
   - Check ESG data mapping
   - Verify company creation
   - Check report generation logs

4. **Database Connection Issues**
   - Verify database URLs
   - Check database permissions
   - Ensure database is running

### Debug Mode
Enable debug logging by setting appropriate log levels in environment variables.

### Log Analysis
- **Event IDs**: Use event IDs to trace processing across services
- **Timestamps**: Check timing of events and processing
- **Error Messages**: Detailed error messages for debugging

## Future Enhancements

1. **Event Queuing**: Implement message queue for reliable event delivery
2. **Batch Processing**: Process multiple events in batches
3. **Event Replay**: Ability to replay failed events
4. **Metrics**: Prometheus metrics for monitoring
5. **Webhooks**: Support for webhook notifications
6. **Event Filtering**: Filter events based on criteria
7. **Retry Logic**: Automatic retry for failed events
8. **Event History**: Store event processing history




