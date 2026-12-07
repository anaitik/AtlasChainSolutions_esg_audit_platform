# Webhook Integration for Audit Status and Payment Automation

This document describes the webhook integration between the Reporting Engine and Payment Automator, enabling automatic payment processing when audits are marked as "passed".

## Overview

The integration creates an automated payment pipeline that:
1. Reporting Engine tracks audit status for ESG reports
2. When audit status is marked as "passed", webhook notification is sent
3. Payment Automator receives webhook and processes payment
4. Payment includes supplier ID and payment amount from audit data

## Architecture

```
ESG Report → Audit Creation → Audit Status: "passed" → Webhook → Payment Automator → Payment Processing
     ↓            ↓              ↓                    ↓           ↓                ↓
Report       Audit Record    Status Update      HTTP POST   Payment Request   Payment Gateway
Generation   (with payment   (triggers webhook)  (JSON)     (with amount &    (external service)
             amount &        notification)                   supplier ID)
             supplier ID)
```

## Services Integration

### 1. Reporting Engine (Port 8000)
- **Enhanced with Audit Management**:
  - `POST /audits` - Create audit records
  - `GET /audits` - List audits with filtering
  - `GET /audits/{audit_id}` - Get specific audit
  - `PATCH /audits/{audit_id}` - Update audit status
  - `POST /audits/{audit_id}/mark_passed` - Mark audit as passed and trigger webhook
  - `GET /webhooks/status` - Check webhook service status

### 2. Payment Automator (Port 7000)
- **New Service for Payment Processing**:
  - `POST /webhook/audit_passed` - Handle audit passed webhooks
  - `GET /payments/{payment_id}/status` - Get payment status
  - `POST /test` - Test payment processing
  - `GET /health` - Health check with connectivity status

## Database Schema

### Reporting Engine - Audits Table
```sql
CREATE TABLE audits (
    id SERIAL PRIMARY KEY,
    report_id INTEGER REFERENCES reports(id),
    company_id INTEGER REFERENCES companies(id),
    supplier_id VARCHAR(255) NOT NULL,
    payment_amount FLOAT NOT NULL,
    currency VARCHAR(3) DEFAULT 'EUR',
    audit_status VARCHAR(20) DEFAULT 'pending',  -- 'pending', 'in_progress', 'passed', 'failed'
    audit_score FLOAT,  -- 0-100 score
    auditor_name VARCHAR(255),
    audit_notes TEXT,
    audit_started_at TIMESTAMP WITH TIME ZONE,
    audit_completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

## Webhook Payload Schema

### Audit Passed Webhook
```json
{
  "audit_id": 123,
  "company_id": 456,
  "supplier_id": "SUPPLIER_001",
  "payment_amount": 5000.00,
  "currency": "EUR",
  "audit_status": "passed",
  "audit_score": 92.5,
  "timestamp": "2024-01-01T12:00:00Z",
  "metadata": {
    "report_id": 789,
    "auditor_name": "John Doe",
    "audit_notes": "Audit completed successfully",
    "source": "reporting_engine"
  }
}
```

## Configuration

### Environment Variables

#### Reporting Engine
```bash
# Database Configuration
DATABASE_URL=postgresql://username:password@localhost:5432/esg_reporting
SECRET_KEY=your-secret-key-here
ENVIRONMENT=development
LOG_LEVEL=INFO
REPORT_OUTPUT_DIR=./reports
MAX_FILE_SIZE_MB=50

# Webhook Configuration
PAYMENT_AUTOMATOR_URL=http://localhost:7000
WEBHOOK_SECRET=your-webhook-secret-here
WEBHOOK_TIMEOUT=30
```

#### Payment Automator
```bash
# Payment Automator Configuration
PORT=7000
HOST=0.0.0.0
DEBUG=false

# Payment Gateway Configuration
PAYMENT_GATEWAY_URL=http://localhost:9000
PAYMENT_TIMEOUT=30

# Webhook Security
WEBHOOK_SECRET=your-webhook-secret-here

# Logging
LOG_LEVEL=INFO
```

## Usage Examples

### 1. Create Audit Record

```bash
curl -X POST http://localhost:8000/audits \
  -H "Content-Type: application/json" \
  -d '{
    "report_id": 1,
    "company_id": 1,
    "supplier_id": "SUPPLIER_001",
    "payment_amount": 5000.00,
    "currency": "EUR",
    "auditor_name": "John Doe",
    "audit_notes": "Initial audit setup"
  }'
```

### 2. Mark Audit as Passed (Triggers Webhook)

```bash
curl -X POST http://localhost:8000/audits/1/mark_passed \
  -H "Content-Type: application/json" \
  -d '{
    "audit_score": 92.5,
    "auditor_name": "John Doe",
    "audit_notes": "Audit completed successfully"
  }'
```

**Response:**
```json
{
  "audit_id": 1,
  "status": "passed",
  "webhook_notification": {
    "webhook_id": "webhook_1704067200000_1234",
    "audit_id": 1,
    "success": true,
    "timestamp": "2024-01-01T12:00:00Z"
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

### 3. Update Audit Status

```bash
curl -X PATCH http://localhost:8000/audits/1 \
  -H "Content-Type: application/json" \
  -d '{
    "audit_status": "in_progress",
    "auditor_name": "Jane Smith"
  }'
```

### 4. Test Payment Processing

```bash
curl -X POST http://localhost:7000/test \
  -H "Content-Type: application/json" \
  -d '{
    "supplier_id": "TEST_SUPPLIER_001",
    "payment_amount": 1000.00,
    "currency": "EUR",
    "audit_id": "test_audit_001"
  }'
```

## Integration Flow

### Automatic Flow
1. **Audit Creation**: Audit record is created with supplier ID and payment amount
2. **Audit Processing**: Audit status is updated through the process
3. **Status Change**: When audit status changes to "passed"
4. **Webhook Trigger**: Webhook notification is automatically sent
5. **Payment Processing**: Payment automator processes the payment
6. **Payment Gateway**: Payment is submitted to external payment gateway

### Manual Flow
1. **Audit Creation**: Manual creation of audit records
2. **Status Updates**: Manual updates to audit status
3. **Explicit Marking**: Explicit marking of audit as "passed"
4. **Webhook Notification**: Immediate webhook notification
5. **Payment Processing**: Automatic payment processing

## Error Handling

### Reporting Engine
- **Webhook Failures**: Logged but don't block audit status updates
- **Network Issues**: Graceful degradation with retry logic
- **Invalid Data**: Validation errors are returned to client

### Payment Automator
- **Webhook Processing Failures**: Detailed error responses
- **Payment Gateway Issues**: Fallback mechanisms and error logging
- **Data Validation**: Invalid payment data is handled gracefully

### Fallback Mechanisms
- **Service Unavailability**: Webhooks are logged for later processing
- **Partial Failures**: Successful operations are preserved
- **Retry Logic**: Failed webhooks can be retried

## Security Considerations

### Webhook Security
- **Secret Validation**: All webhooks include secret validation
- **Data Sanitization**: Input data is sanitized and validated
- **Access Control**: Webhook endpoints should be protected

### Payment Security
- **Amount Validation**: Payment amounts are validated before processing
- **Supplier Verification**: Supplier IDs are validated
- **Audit Trail**: Complete audit trail for all payments

### Network Security
- **HTTPS**: Use HTTPS in production environments
- **Authentication**: Implement API key authentication
- **Rate Limiting**: Protect against abuse

## Monitoring and Health Checks

### Health Endpoints
- **Reporting Engine**: `GET http://localhost:8000/health`
- **Payment Automator**: `GET http://localhost:7000/health`
- **Webhook Status**: `GET http://localhost:8000/webhooks/status`

### Webhook Monitoring
- **Webhook Status**: Check webhook service connectivity
- **Payment Status**: Monitor payment processing status
- **Error Tracking**: Comprehensive error logging with context

## Testing

### Run Integration Tests
```bash
python test_webhook_integration.py
```

### Test Coverage
- Service health checks
- Test data setup
- Direct webhook endpoint testing
- Complete webhook integration flow
- Audit status updates
- Webhook status monitoring

### Manual Testing
```bash
# Test webhook endpoint directly
curl -X POST http://localhost:7000/webhook/audit_passed \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Secret: your-webhook-secret-here" \
  -d '{
    "audit_id": 123,
    "supplier_id": "TEST_SUPPLIER_001",
    "payment_amount": 1000.00,
    "currency": "EUR",
    "audit_status": "passed"
  }'
```

## Performance Considerations

### Webhook Processing
- **Asynchronous Processing**: Webhooks are processed asynchronously
- **Timeout Handling**: Configurable timeouts for webhook requests
- **Error Recovery**: Failed webhooks can be retried

### Payment Processing
- **Gateway Integration**: Efficient integration with payment gateways
- **Transaction Management**: Proper transaction handling
- **Status Tracking**: Real-time payment status updates

### Scalability
- **Horizontal Scaling**: Services can be scaled independently
- **Load Balancing**: Multiple instances can handle webhooks
- **Queue Systems**: Future enhancement for high-volume scenarios

## Troubleshooting

### Common Issues

1. **Webhooks Not Being Sent**
   - Check reporting engine logs
   - Verify PAYMENT_AUTOMATOR_URL configuration
   - Test network connectivity

2. **Webhooks Not Being Received**
   - Check payment automator logs
   - Verify webhook endpoint accessibility
   - Check webhook secret configuration

3. **Payments Not Being Processed**
   - Check payment gateway connectivity
   - Verify payment data validation
   - Check payment gateway configuration

4. **Audit Status Not Updating**
   - Check database connectivity
   - Verify audit record existence
   - Check audit status validation

### Debug Mode
Enable debug logging by setting appropriate log levels in environment variables.

### Log Analysis
- **Webhook IDs**: Use webhook IDs to trace processing across services
- **Payment IDs**: Track payment processing with unique payment IDs
- **Error Messages**: Detailed error messages for debugging

## Future Enhancements

1. **Webhook Queuing**: Implement message queue for reliable webhook delivery
2. **Batch Processing**: Process multiple webhooks in batches
3. **Webhook Replay**: Ability to replay failed webhooks
4. **Metrics**: Prometheus metrics for monitoring
5. **Notifications**: Support for notification systems
6. **Webhook Filtering**: Filter webhooks based on criteria
7. **Retry Logic**: Automatic retry for failed webhooks
8. **Webhook History**: Store webhook processing history
9. **Payment Scheduling**: Support for scheduled payments
10. **Multi-Currency**: Enhanced multi-currency support




