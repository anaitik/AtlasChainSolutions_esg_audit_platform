# Hash Anchor Integration for ESG Data Validator

This document describes the integration between the ESG Data Validator and the Hash Anchor service, enabling automatic on-chain proof creation for verified ESG records.

## Overview

The integration automatically:
1. Validates ESG data using the ESG Data Validator
2. When validation status is "verified" (excellent/good), sends the payload to Hash Anchor service
3. Creates on-chain proof on Hedera Testnet
4. Stores the returned transaction ID in PostgreSQL

## Architecture

```
ESG Data → Data Validator → Hash Anchor → Hedera Testnet
    ↓           ↓              ↓            ↓
Validation   Scoring      On-chain      Transaction
Results      (0-100)      Proof         ID Storage
```

## Services Integration

### 1. ESG Data Validator (Port 5000)
- **Enhanced Endpoints**:
  - `POST /validate` - Now supports `auto_anchor` parameter
  - `POST /anchor` - Manual anchoring of verified records
  - `GET /anchor/status/<record_id>` - Get anchor status for a record
  - `GET /integration/health` - Check connectivity to hash-anchor and database

### 2. Hash Anchor Service (Port 8080)
- **Existing Endpoints**:
  - `POST /anchor` - Anchor ESG record to Hedera
  - `GET /anchor/:hash` - Get anchored record by hash
  - `GET /anchor/company/:company_id` - Get records by company
  - `GET /health` - Health check

## Configuration

### Environment Variables

#### Data Validator
```bash
# Data Validator API Server
PORT=5000
HOST=0.0.0.0
DEBUG=false

# Hash Anchor Integration
HASH_ANCHOR_URL=http://localhost:8080
HASH_ANCHOR_TIMEOUT=30

# Database Configuration
DATABASE_URL=postgres://user:password@localhost:5432/hash_anchor?sslmode=disable

# Logging
LOG_LEVEL=INFO
```

#### Hash Anchor Service
```bash
# Database Configuration
DATABASE_URL=postgres://user:password@localhost:5432/hash_anchor?sslmode=disable

# Hedera Configuration
HEDERA_NETWORK=testnet
HEDERA_ACCOUNT_ID=0.0.123456
HEDERA_PRIVATE_KEY=your_private_key_here
HEDERA_TOPIC_ID=0.0.789012

# Server Configuration
PORT=8080
ENV=development
```

## Database Schema

### Anchored Records Table (Hash Anchor)
```sql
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

### Validation-Anchor Mappings Table (Data Validator)
```sql
CREATE TABLE validation_anchor_mappings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    validation_record_id VARCHAR(255) NOT NULL,
    validation_score INTEGER NOT NULL,
    validation_status VARCHAR(50) NOT NULL,
    anchor_hash VARCHAR(64),
    hedera_tx_id VARCHAR(255),
    block_hash VARCHAR(255),
    anchor_status VARCHAR(50),
    integration_id VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

## Usage Examples

### 1. Automatic Anchoring (Recommended)

```bash
curl -X POST http://localhost:5000/validate \
  -H "Content-Type: application/json" \
  -d '{
    "record": {
      "record_id": "ESG-2024-001",
      "company_name": "Green Energy Corp",
      "carbon_emissions": 150.5,
      "renewable_energy_percentage": 85.2,
      "source": "verified_auditor"
    },
    "auto_anchor": true
  }'
```

**Response:**
```json
{
  "record_id": "ESG-2024-001",
  "score": 87,
  "status": "good",
  "details": {
    "completeness_score": 90,
    "consistency_score": 85,
    "source_reputation_score": 85
  },
  "anchor_result": {
    "integration_id": "hash_int_1704067200000_1234",
    "success": true,
    "anchor_response": {
      "hash": "abc123...",
      "hedera_tx_id": "0.0.123456@1704067200.123456789",
      "status": "success"
    }
  }
}
```

### 2. Manual Anchoring

```bash
# Step 1: Validate without auto-anchor
curl -X POST http://localhost:5000/validate \
  -H "Content-Type: application/json" \
  -d '{
    "record": { /* ESG data */ },
    "auto_anchor": false
  }'

# Step 2: Manually anchor if verified
curl -X POST http://localhost:5000/anchor \
  -H "Content-Type: application/json" \
  -d '{
    "validation_result": {
      "record_id": "ESG-2024-001",
      "score": 87,
      "status": "good"
    },
    "original_data": { /* original ESG data */ }
  }'
```

### 3. Check Anchor Status

```bash
curl http://localhost:5000/anchor/status/ESG-2024-001
```

**Response:**
```json
{
  "record_id": "ESG-2024-001",
  "anchor_status": {
    "validation_record_id": "ESG-2024-001",
    "validation_score": 87,
    "validation_status": "good",
    "anchor_hash": "abc123...",
    "hedera_tx_id": "0.0.123456@1704067200.123456789",
    "anchor_status": "success"
  }
}
```

## Integration Flow

### Automatic Flow
1. **Data Validation**: ESG data is validated and scored (0-100)
2. **Status Check**: If status is "excellent" (≥90) or "good" (≥75), proceed to anchoring
3. **Payload Preparation**: Prepare payload for hash-anchor service
4. **Hash Anchoring**: Send to hash-anchor service for on-chain proof creation
5. **Transaction Storage**: Store returned transaction ID in PostgreSQL
6. **Response**: Return validation and anchoring results

### Manual Flow
1. **Data Validation**: ESG data is validated without auto-anchoring
2. **Manual Decision**: User decides whether to anchor based on validation results
3. **Manual Anchoring**: Explicit call to `/anchor` endpoint
4. **Transaction Storage**: Store transaction ID in PostgreSQL

## Error Handling

### Validation Errors
- **Low Score**: Records with score < 75 are not automatically anchored
- **Missing Data**: Required fields missing result in validation failure
- **Invalid Format**: Data format errors are caught during validation

### Anchoring Errors
- **Service Unavailable**: Hash-anchor service down - graceful degradation
- **Network Issues**: Timeout handling with retry logic
- **Database Errors**: Transaction rollback on database failures

### Fallback Mechanisms
- **Mock Validation**: If data-validator API is unavailable, use mock validation
- **Partial Success**: If anchoring fails, record is still stored in database
- **Error Logging**: Comprehensive logging for debugging and monitoring

## Monitoring and Health Checks

### Health Endpoints
- **Data Validator**: `GET http://localhost:5000/health`
- **Hash Anchor**: `GET http://localhost:8080/health`
- **Integration Health**: `GET http://localhost:5000/integration/health`

### Integration Health Response
```json
{
  "integration_health": {
    "hash_anchor": {
      "connected": true,
      "service_info": {
        "status": "healthy",
        "service": "hash-anchor",
        "version": "1.0.0"
      }
    },
    "database": {
      "connected": true
    }
  }
}
```

## Testing

### Run Integration Tests
```bash
cd data-validator
python test_hash_anchor_integration.py
```

### Test Coverage
- Service health checks
- Verified record auto-anchoring
- Poor record no-anchoring
- Manual anchoring
- Anchor status retrieval
- Integration health monitoring

## Security Considerations

### Data Privacy
- ESG data is hashed before anchoring (only hash is stored on-chain)
- Original data remains in PostgreSQL with access controls
- Metadata includes validation details for audit trails

### Access Control
- API endpoints should be protected with authentication
- Database connections use SSL in production
- Private keys for Hedera are stored securely

### Audit Trail
- All validation and anchoring activities are logged
- Transaction IDs provide immutable proof of anchoring
- Integration IDs enable end-to-end tracing

## Performance Considerations

### Timeouts
- Hash-anchor service calls: 30 seconds default
- Database operations: Connection pooling
- Validation processing: Optimized for batch operations

### Scalability
- Database indexing on frequently queried fields
- Connection pooling for database access
- Async processing for high-volume scenarios (future enhancement)

## Troubleshooting

### Common Issues

1. **Hash Anchor Service Unavailable**
   - Check if service is running on port 8080
   - Verify database connectivity
   - Check Hedera network configuration

2. **Database Connection Issues**
   - Verify PostgreSQL is running
   - Check DATABASE_URL configuration
   - Ensure database user has proper permissions

3. **Validation Failures**
   - Check ESG data format against ruleset
   - Verify required fields are present
   - Review validation rules in esg_ruleset.yaml

4. **Anchoring Failures**
   - Check Hedera network connectivity
   - Verify Hedera account configuration
   - Review transaction limits and fees

### Debug Mode
Enable debug logging by setting `DEBUG=true` in environment variables.

### Log Analysis
- Integration IDs enable tracing across services
- Error messages include context for debugging
- Performance metrics logged for optimization




