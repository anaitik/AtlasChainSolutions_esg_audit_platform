# Atlas ERP Connector

A Node.js microservice for connecting to external ERP systems and normalizing invoice, purchase order, and emissions data into a unified JSON schema.

## Features

- **Multi-ERP Support**: Configurable connectors for Odoo and Datev (with mock implementation)
- **Unified Data Schema**: Normalizes data from different systems into a consistent format
- **REST API**: Comprehensive REST endpoints for data retrieval and transmission
- **Real-time Monitoring**: Health checks and connector status monitoring
- **Flexible Configuration**: Environment-based configuration with validation
- **Robust Error Handling**: Comprehensive logging and error management
- **Scalable Architecture**: Extensible connector system for adding new ERP systems

## Quick Start

### Prerequisites

- Node.js 16.0.0 or higher
- npm or yarn package manager

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd atlas-erp-connector
```

2. Install dependencies:
```bash
npm install
```

3. Copy environment configuration:
```bash
cp env.example .env
```

4. Update the `.env` file with your ERP system configurations:
```bash
# Odoo Configuration
ODOO_BASE_URL=http://your-odoo-instance:8069
ODOO_DATABASE=your-database
ODOO_USERNAME=your-username
ODOO_PASSWORD=your-password

# Datev Configuration
DATEV_BASE_URL=http://your-datev-instance:3001
DATEV_CLIENT_ID=your-client-id
DATEV_CLIENT_SECRET=your-client-secret
DATEV_API_KEY=your-api-key
```

5. Start the service:
```bash
# Development mode
npm run dev

# Production mode
npm start
```

The service will be available at `http://localhost:3000`

## API Endpoints

### Health & Status

- `GET /health` - Service health check
- `GET /api/health` - Detailed health status including connector status
- `GET /api/connectors` - List all connectors and their status

### Data Retrieval

- `GET /api/invoices` - Fetch invoices from all connected systems
- `GET /api/purchase-orders` - Fetch purchase orders from all connected systems
- `GET /api/emissions` - Fetch emissions data from all connected systems

### Data Transmission

- `POST /api/invoices` - Send invoice data to external systems
- `POST /api/purchase-orders` - Send purchase order data to external systems
- `POST /api/emissions` - Send emissions data to external systems

### Utilities

- `GET /api/schema` - Get the unified data schema definition
- `POST /api/normalize` - Normalize external data to unified schema

## API Usage Examples

### Fetch Invoices

```bash
# Fetch all invoices
curl http://localhost:3000/api/invoices

# Fetch invoices from specific system
curl http://localhost:3000/api/invoices?system=odoo

# Fetch invoices with filters
curl "http://localhost:3000/api/invoices?dateFrom=2024-01-01&dateTo=2024-12-31&status=approved"
```

### Fetch Purchase Orders

```bash
# Fetch all purchase orders
curl http://localhost:3000/api/purchase-orders

# Fetch from specific system with filters
curl "http://localhost:3000/api/purchase-orders?system=datev&supplierId=SUP-001"
```

### Fetch Emissions Data

```bash
# Fetch all emissions data
curl http://localhost:3000/api/emissions

# Fetch with date range
curl "http://localhost:3000/api/emissions?dateFrom=2024-01-01&dateTo=2024-12-31"
```

### Send Data to External Systems

```bash
# Send invoice data
curl -X POST http://localhost:3000/api/invoices \
  -H "Content-Type: application/json" \
  -d '{
    "system": "odoo",
    "data": {
      "partner_id": "SUP-001",
      "amount_total": 1000.00,
      "currency_id": "EUR",
      "invoice_date": "2024-01-15"
    }
  }'
```

## Unified Data Schema

All data is normalized into the following unified schema:

```json
{
  "supplier_id": "string (required)",
  "invoice_id": "string (required)",
  "document_type": "invoice|purchase_order|emission_record (required)",
  "status": "pending|approved|rejected|paid|cancelled (required)",
  "amount": "number (required)",
  "currency": "string (default: EUR)",
  "emission_tonnes": "number (required for emission_record)",
  "created_at": "ISO 8601 timestamp (required)",
  "updated_at": "ISO 8601 timestamp (required)",
  "due_date": "ISO 8601 timestamp (optional)",
  "line_items": "array (optional)",
  "source_system": "string (required)",
  "external_id": "string (required)",
  "metadata": "object (optional)",
  "tags": "array (optional)"
}
```

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3000 |
| `HOST` | Server host | localhost |
| `NODE_ENV` | Environment | development |
| `LOG_LEVEL` | Logging level | info |
| `ODOO_BASE_URL` | Odoo instance URL | http://localhost:8069 |
| `ODOO_DATABASE` | Odoo database name | odoo |
| `ODOO_USERNAME` | Odoo username | admin |
| `ODOO_PASSWORD` | Odoo password | admin |
| `DATEV_BASE_URL` | Datev API URL | http://localhost:3001 |
| `DATEV_CLIENT_ID` | Datev client ID | test-client |
| `DATEV_CLIENT_SECRET` | Datev client secret | test-secret |
| `DATEV_API_KEY` | Datev API key | test-api-key |

### Configuration File

You can also use a JSON configuration file at `config/default.json`:

```json
{
  "connectors": [
    {
      "name": "odoo",
      "type": "odoo",
      "baseUrl": "http://localhost:8069",
      "database": "odoo",
      "username": "admin",
      "password": "admin",
      "enabled": true
    }
  ],
  "server": {
    "port": 3000,
    "host": "localhost"
  },
  "logging": {
    "level": "info",
    "format": "json"
  }
}
```

## Connector Development

### Adding a New Connector

1. Create a new connector class extending `BaseConnector`:

```javascript
const BaseConnector = require('./BaseConnector');

class MyERPConnector extends BaseConnector {
  async connect() {
    // Implementation
  }
  
  async fetchInvoices(filters = {}) {
    // Implementation
  }
  
  // ... other required methods
}
```

2. Register the connector in `ConnectorManager`:

```javascript
// In createConnector method
case 'myerp':
  return new MyERPConnector(config);
```

3. Add configuration schema in `connectorConfig.js`

### Base Connector Interface

All connectors must implement these methods:

- `connect()` - Establish connection to external system
- `disconnect()` - Close connection
- `testConnection()` - Test connection health
- `fetchInvoices(filters)` - Retrieve invoices
- `fetchPurchaseOrders(filters)` - Retrieve purchase orders
- `fetchEmissions(filters)` - Retrieve emissions data
- `sendData(endpoint, data, method)` - Send data to external system
- `normalizeData(rawData, dataType)` - Normalize data to unified schema

## Development

### Scripts

```bash
# Start in development mode with auto-reload
npm run dev

# Start in production mode
npm start

# Run tests
npm test

# Run linting
npm run lint
```

### Project Structure

```
atlas-erp-connector/
├── src/
│   ├── app.js                 # Main application entry point
│   ├── config/
│   │   └── connectorConfig.js # Configuration management
│   ├── connectors/
│   │   ├── BaseConnector.js   # Base connector interface
│   │   ├── OdooConnector.js   # Odoo implementation
│   │   └── DatevConnector.js  # Datev implementation
│   ├── routes/
│   │   └── api.js            # API route definitions
│   ├── schemas/
│   │   └── unifiedSchema.js  # Data validation schemas
│   ├── services/
│   │   ├── connectorManager.js    # Connector lifecycle management
│   │   └── normalizationService.js # Data normalization
│   └── utils/
│       └── logger.js         # Logging utility
├── config/
│   └── default.json          # Default configuration
├── logs/                     # Log files (created at runtime)
├── package.json
├── env.example              # Environment variables template
└── README.md
```

## Monitoring & Logging

### Health Checks

The service provides comprehensive health monitoring:

- Service health: `GET /health`
- Connector status: `GET /api/health`
- Individual connector status: `GET /api/connectors`

### Logging

Logs are written to:
- Console (development)
- `logs/combined.log` (all logs)
- `logs/error.log` (errors only)

Log levels: `error`, `warn`, `info`, `debug`

## Error Handling

The service includes comprehensive error handling:

- Connection failures are logged and reported
- Individual connector failures don't affect other connectors
- API errors return structured error responses
- Graceful shutdown on SIGTERM/SIGINT

## Security

- Helmet.js for security headers
- CORS configuration
- Input validation with Joi
- Environment variable protection
- No sensitive data in logs

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions:
- Create an issue in the repository
- Check the logs in `logs/` directory
- Verify configuration in `.env` file
- Test individual connectors using the health endpoints
