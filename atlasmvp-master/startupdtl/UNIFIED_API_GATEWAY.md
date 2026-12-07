# Unified API Gateway with JWT Authentication

This document describes the unified API gateway that exposes all service APIs under standardized routes with JWT-based authentication and role-based access control.

## Overview

The unified API gateway provides:
- **Standardized Routes**: All services exposed under `/data`, `/audit`, `/reports`, `/payments`
- **JWT Authentication**: Secure token-based authentication
- **Role-Based Access Control**: Admin, Auditor, Supplier roles with different permissions
- **Service Aggregation**: Single entry point for all microservices
- **Security Features**: Rate limiting, CORS, security headers

## Architecture

```
Client → API Gateway (Port 4000) → Microservices
   ↓           ↓                        ↓
JWT Auth   Route Proxy            Service APIs
   ↓           ↓                        ↓
RBAC       Service Clients        Data Processing
```

## Service Integration

### Unified Routes

| Route | Description | Services Integrated |
|-------|-------------|-------------------|
| `/data` | Data processing and validation | Schema Mapper, Data Validator, Atlas ERP Connector |
| `/audit` | Audit management | Reporting Engine |
| `/reports` | Report generation and management | Reporting Engine, Hash Anchor |
| `/payments` | Payment processing | Payment Automator |

### Service URLs

- **API Gateway**: `http://localhost:4000`
- **Schema Mapper**: `http://localhost:3001`
- **Data Validator**: `http://localhost:5000`
- **Hash Anchor**: `http://localhost:8080`
- **Reporting Engine**: `http://localhost:8000`
- **Payment Automator**: `http://localhost:7000`
- **Atlas ERP Connector**: `http://localhost:3000`

## Authentication & Authorization

### JWT Token Structure
```json
{
  "userId": "user_id",
  "email": "user@example.com",
  "role": "admin|auditor|supplier",
  "companyId": "company_id",
  "iat": 1640995200,
  "exp": 1641081600
}
```

### Role-Based Access Control

| Role | Data Routes | Audit Routes | Reports Routes | Payments Routes |
|------|-------------|--------------|----------------|-----------------|
| **Admin** | ✅ Full Access | ✅ Full Access | ✅ Full Access | ✅ Full Access |
| **Auditor** | ✅ Read/Validate | ✅ Full Access | ✅ Read/Generate | ✅ Read/Process |
| **Supplier** | ✅ Process Data | ❌ No Access | ✅ Read Own | ❌ No Access |

## API Endpoints

### Data Routes (`/data`)

#### Data Processing
- `POST /data/process` - Process data through ERP connector
- `POST /data/invoices/process` - Process invoice data
- `POST /data/purchase-orders/process` - Process purchase order data
- `POST /data/emissions/process` - Process emissions data

#### Data Mapping & Validation
- `GET /data/schemas/:schemaType` - Get available schemas
- `POST /data/map` - Map data using schema mapper
- `POST /data/validate` - Validate data using schema mapper
- `POST /data/validate-record` - Validate single record
- `POST /data/validate-batch` - Validate multiple records

#### Integration Management
- `GET /data/connectors` - Get available ERP connectors
- `GET /data/integration/health` - Check integration health

### Audit Routes (`/audit`)

#### Audit Management
- `POST /audit` - Create new audit record
- `GET /audit` - List audits with filtering
- `GET /audit/:auditId` - Get specific audit
- `PATCH /audit/:auditId` - Update audit status
- `POST /audit/:auditId/mark-passed` - Mark audit as passed

#### Audit Filtering
- `GET /audit/company/:companyId` - Get audits for company
- `GET /audit/status/:status` - Get audits by status
- `GET /audit/webhooks/status` - Get webhook service status

### Reports Routes (`/reports`)

#### Report Management
- `GET /reports` - List reports with filtering
- `GET /reports/:reportId` - Get specific report
- `POST /reports/generate` - Generate new ESG report
- `DELETE /reports/:reportId` - Delete specific report

#### Company Reports
- `GET /reports/company/:companyId` - Get reports for company

#### Analysis & Trends
- `GET /reports/analysis/:companyId/processed` - Get processed ESG data
- `GET /reports/analysis/:companyId/trends` - Get ESG trends

#### Version Management
- `GET /reports/versioning/:companyId/history` - Get version history
- `GET /reports/versioning/:companyId/latest` - Get latest version
- `GET /reports/versioning/:companyId/next` - Get next version
- `GET /reports/versioning/:companyId/statistics` - Get version statistics
- `POST /reports/versioning/:companyId/cleanup` - Cleanup old versions

#### Blockchain Integration
- `POST /reports/anchor` - Anchor ESG data to blockchain
- `GET /reports/anchor/:hash` - Get anchored record by hash
- `GET /reports/anchor/company/:companyId` - Get anchored records for company

### Payments Routes (`/payments`)

#### Payment Processing
- `POST /payments/process` - Process payment for audit passed
- `GET /payments/:paymentId/status` - Get payment status
- `POST /payments/test` - Test payment processing
- `GET /payments/health` - Get payment automator health

## Usage Examples

### Authentication

```bash
# Login as admin
curl -X POST http://localhost:4000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@test.com",
    "password": "admin123"
  }'

# Response
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "user_id",
    "email": "admin@test.com",
    "role": "admin"
  }
}
```

### Data Processing

```bash
# Process ESG data
curl -X POST http://localhost:4000/data/process \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "company_name": "Green Energy Corp",
    "carbon_emissions": 150.5,
    "renewable_energy_percentage": 85.2
  }'
```

### Audit Management

```bash
# Create audit record
curl -X POST http://localhost:4000/audit \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "report_id": 1,
    "company_id": 1,
    "supplier_id": "SUPPLIER_001",
    "payment_amount": 5000.00,
    "currency": "EUR"
  }'

# Mark audit as passed
curl -X POST http://localhost:4000/audit/1/mark-passed \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "audit_score": 92.5,
    "auditor_name": "John Doe"
  }'
```

### Report Generation

```bash
# Generate ESG report
curl -X POST http://localhost:4000/reports/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "company_id": 1,
    "template_type": "CSRD",
    "file_format": "PDF",
    "reporting_period": "2024-Q1"
  }'
```

### Payment Processing

```bash
# Process payment
curl -X POST http://localhost:4000/payments/process \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "audit_id": 1,
    "company_id": 1,
    "supplier_id": "SUPPLIER_001",
    "payment_amount": 5000.00,
    "currency": "EUR"
  }'
```

## Configuration

### Environment Variables

```bash
# API Gateway Configuration
PORT=4000
NODE_ENV=development

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=7d

# Service URLs
SCHEMA_MAPPER_URL=http://localhost:3001
DATA_VALIDATOR_URL=http://localhost:5000
HASH_ANCHOR_URL=http://localhost:8080
REPORTING_ENGINE_URL=http://localhost:8000
PAYMENT_AUTOMATOR_URL=http://localhost:7000
ATLAS_ERP_CONNECTOR_URL=http://localhost:3000

# CORS Configuration
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001,http://localhost:5173

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## Security Features

### JWT Authentication
- **Token-based**: Secure JWT tokens for authentication
- **Expiration**: Configurable token expiration
- **Refresh Tokens**: Support for refresh token rotation
- **Role Claims**: User roles embedded in tokens

### Rate Limiting
- **IP-based**: Rate limiting per IP address
- **Configurable**: Adjustable limits and windows
- **Headers**: Rate limit information in response headers

### CORS Protection
- **Origin Control**: Configurable allowed origins
- **Credentials**: Support for credential-based requests
- **Methods**: Controlled HTTP methods

### Security Headers
- **Helmet**: Security headers middleware
- **CSP**: Content Security Policy
- **XSS Protection**: Cross-site scripting protection

## Error Handling

### Standard Error Format
```json
{
  "error": "Error Type",
  "message": "Detailed error message",
  "timestamp": "2024-01-01T12:00:00Z",
  "path": "/api/endpoint"
}
```

### HTTP Status Codes
- **200**: Success
- **201**: Created
- **400**: Bad Request
- **401**: Unauthorized
- **403**: Forbidden
- **404**: Not Found
- **429**: Too Many Requests
- **500**: Internal Server Error

## Monitoring & Health Checks

### Health Endpoints
- `GET /health` - API Gateway health
- `GET /data/integration/health` - Data service integration health
- `GET /audit/webhooks/status` - Audit webhook status
- `GET /payments/health` - Payment automator health

### Service Status
```json
{
  "status": "healthy",
  "service": "api-gateway",
  "version": "1.0.0",
  "timestamp": "2024-01-01T12:00:00Z",
  "services": {
    "schema_mapper": "healthy",
    "data_validator": "healthy",
    "hash_anchor": "healthy",
    "reporting_engine": "healthy",
    "payment_automator": "healthy"
  }
}
```

## Testing

### Run Integration Tests
```bash
python test_unified_api_gateway.py
```

### Test Coverage
- API Gateway health checks
- JWT authentication for all roles
- Data route functionality
- Audit route functionality
- Reports route functionality
- Payments route functionality
- Role-based access control
- Service integration health

### Manual Testing
```bash
# Test authentication
curl -X POST http://localhost:4000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@test.com", "password": "admin123"}'

# Test protected route
curl -X GET http://localhost:4000/data/connectors \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Performance Considerations

### Caching
- **Service Responses**: Cache service responses where appropriate
- **Token Validation**: Cache user information from tokens
- **Health Checks**: Cache service health status

### Connection Pooling
- **HTTP Clients**: Reuse HTTP connections to services
- **Timeout Configuration**: Configurable timeouts for service calls
- **Retry Logic**: Automatic retry for failed service calls

### Load Balancing
- **Service Discovery**: Support for service discovery
- **Health Checks**: Regular health checks for services
- **Circuit Breakers**: Circuit breaker pattern for failing services

## Deployment

### Docker Support
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 4000
CMD ["npm", "start"]
```

### Environment Setup
```bash
# Install dependencies
npm install

# Set environment variables
cp env.example .env

# Start the service
npm start
```

### Production Considerations
- **HTTPS**: Use HTTPS in production
- **Secret Management**: Secure JWT secret management
- **Logging**: Comprehensive logging and monitoring
- **Scaling**: Horizontal scaling support

## Troubleshooting

### Common Issues

1. **Authentication Failures**
   - Check JWT secret configuration
   - Verify token expiration
   - Validate user credentials

2. **Service Connection Issues**
   - Check service URLs in configuration
   - Verify service health
   - Check network connectivity

3. **Permission Denied**
   - Verify user roles
   - Check route permissions
   - Validate token claims

4. **Rate Limiting**
   - Check rate limit configuration
   - Monitor request patterns
   - Adjust limits if needed

### Debug Mode
Enable debug logging by setting `NODE_ENV=development` and appropriate log levels.

### Log Analysis
- **Request Logging**: Morgan middleware for request logging
- **Error Logging**: Comprehensive error logging
- **Service Logs**: Service-specific logging
- **Performance Metrics**: Request timing and performance data

## Future Enhancements

1. **API Versioning**: Support for API versioning
2. **GraphQL Integration**: Enhanced GraphQL support
3. **WebSocket Support**: Real-time communication
4. **Metrics Collection**: Prometheus metrics
5. **Distributed Tracing**: OpenTelemetry integration
6. **Service Mesh**: Istio integration
7. **API Documentation**: Enhanced API documentation
8. **SDK Generation**: Automatic SDK generation
9. **Webhook Support**: Webhook management
10. **Multi-tenancy**: Multi-tenant support




