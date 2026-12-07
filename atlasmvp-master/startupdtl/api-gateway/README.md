# ESG Platform API Gateway

A comprehensive API Gateway built with Node.js, Express, and GraphQL that aggregates endpoints from multiple ESG platform services with JWT authentication and role-based access control.

## Features

- **GraphQL API**: Unified GraphQL interface for all services
- **JWT Authentication**: Secure token-based authentication
- **Role-Based Access Control**: Admin, Supplier, and Auditor roles
- **Service Aggregation**: Integrates with schema-mapper, data-validator, hash-anchor, and reporting-engine
- **Rate Limiting**: Built-in request rate limiting
- **Security**: Helmet.js security headers and CORS protection
- **Health Monitoring**: Comprehensive health checks for all services

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   API Gateway   │    │   Services      │
│   (React/Vue)   │◄──►│   (GraphQL)     │◄──►│   - Schema Mapper│
└─────────────────┘    └─────────────────┘    │   - Data Validator│
                                              │   - Hash Anchor  │
                                              │   - Reporting    │
                                              └─────────────────┘
```

## Services Integration

### Schema Mapper Service
- **URL**: `http://localhost:3000`
- **Endpoints**: Data mapping, schema validation, file processing
- **GraphQL Operations**: `mapData`, `validateData`, `getSchema`

### Data Validator Service
- **URL**: `http://localhost:5000`
- **Endpoints**: ESG data validation and scoring
- **GraphQL Operations**: `validateData`, `validateBatch`

### Hash Anchor Service
- **URL**: `http://localhost:8080`
- **Endpoints**: Blockchain anchoring of ESG records
- **GraphQL Operations**: `anchorESGRecord`, `getAnchoredRecord`, `getAnchoredRecordsByCompany`

### Reporting Engine Service
- **URL**: `http://localhost:8000`
- **Endpoints**: ESG report generation and management
- **GraphQL Operations**: `createCompany`, `createESGData`, `generateReport`, `getReports`, etc.

## User Roles

### Admin
- Full access to all operations
- User management
- System administration
- All reporting and data operations

### Supplier
- Data submission and validation
- Company and ESG data management
- Report generation for own company
- Limited access to other companies' data

### Auditor
- Read-only access to all data
- Report generation and analysis
- Data validation and verification
- No data modification capabilities

## Installation

1. **Clone and navigate to the project**:
   ```bash
   cd api-gateway
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Environment setup**:
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

4. **Start the service**:
   ```bash
   # Development
   npm run dev
   
   # Production
   npm start
   ```

## Configuration

### Environment Variables

```env
# Server Configuration
PORT=4000
NODE_ENV=development

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=7d

# Service URLs
SCHEMA_MAPPER_URL=http://localhost:3000
DATA_VALIDATOR_URL=http://localhost:5000
HASH_ANCHOR_URL=http://localhost:8080
REPORTING_ENGINE_URL=http://localhost:8000

# CORS Configuration
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001,http://localhost:5173

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Admin User (for initial setup)
ADMIN_EMAIL=admin@esgplatform.com
ADMIN_PASSWORD=admin123
```

## API Endpoints

### REST Endpoints

- `GET /` - API information and documentation
- `POST /auth/login` - User authentication
- `POST /auth/register` - User registration (Admin only)
- `POST /auth/refresh` - Token refresh
- `GET /auth/me` - Current user info
- `GET /auth/users` - List all users (Admin only)
- `GET /health` - Basic health check
- `GET /health/detailed` - Detailed health check with service status
- `GET /health/services` - Individual service health checks

### GraphQL Endpoint

- `POST /graphql` - GraphQL API endpoint
- `GET /graphql` - GraphiQL interface (development only)

## GraphQL Schema

### Authentication

```graphql
type AuthResponse {
  message: String!
  user: User!
  accessToken: String!
  refreshToken: String!
  expiresIn: String!
}

type User {
  id: ID!
  email: String!
  role: UserRole!
  companyId: Int
  createdAt: String!
  updatedAt: String!
}

enum UserRole {
  ADMIN
  SUPPLIER
  AUDITOR
}
```

### Schema Mapper Operations

```graphql
type MappingResult {
  success: Boolean!
  mappedData: JSON
  errors: [String!]
  warnings: [String!]
  processingTime: Float
}

type Mutation {
  mapData(input: MappingInput!): MappingResult!
  validateData(input: ValidationInput!): ValidationResult!
}
```

### Data Validator Operations

```graphql
type ValidationResult {
  recordId: String!
  score: Int!
  status: ValidationStatus!
  details: ValidationDetails
}

enum ValidationStatus {
  EXCELLENT
  GOOD
  FAIR
  POOR
  ERROR
}
```

### Hash Anchor Operations

```graphql
type AnchorResponse {
  success: Boolean!
  hash: String
  status: AnchorStatus!
  message: String!
  timestamp: String!
  guardianTxId: String
}

type Mutation {
  anchorESGRecord(input: AnchorInput!): AnchorResponse!
}
```

### Reporting Engine Operations

```graphql
type Company {
  id: ID!
  name: String!
  isin: String!
  sector: String!
  country: String!
  createdAt: String!
  updatedAt: String
}

type ESGData {
  id: ID!
  companyId: Int!
  reportingPeriod: String!
  carbonFootprint: Float
  # ... other ESG metrics
}

type Report {
  id: ID!
  companyId: Int!
  templateType: TemplateType!
  version: String!
  fileFormat: FileFormat!
  filePath: String!
  status: String!
  generatedAt: String!
}
```

## Usage Examples

### Authentication

```javascript
// Login
const loginMutation = `
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      message
      user {
        id
        email
        role
      }
      accessToken
      refreshToken
      expiresIn
    }
  }
`;

const variables = {
  input: {
    email: "admin@esgplatform.com",
    password: "admin123"
  }
};
```

### Data Mapping

```javascript
// Map ESG data
const mapDataMutation = `
  mutation MapData($input: MappingInput!) {
    mapData(input: $input) {
      success
      mappedData
      errors
      warnings
      processingTime
    }
  }
`;

const variables = {
  input: {
    data: {
      company: "Green Energy Corp",
      emissions: 150.5,
      renewable_percentage: 85.2
    },
    mappingRules: {
      company: "company_name",
      emissions: "carbon_emissions",
      renewable_percentage: "renewable_energy_percentage"
    },
    format: "json"
  }
};
```

### Data Validation

```javascript
// Validate ESG record
const validateMutation = `
  mutation ValidateData($input: ValidationInput!) {
    validateData(input: $input) {
      recordId
      score
      status
      details {
        completenessScore
        consistencyScore
        sourceReputationScore
      }
    }
  }
`;
```

### Report Generation

```javascript
// Generate ESG report
const generateReportMutation = `
  mutation GenerateReport($input: ReportRequestInput!) {
    generateReport(input: $input) {
      id
      companyId
      templateType
      version
      fileFormat
      filePath
      status
      generatedAt
    }
  }
`;
```

## Security Features

### JWT Authentication
- Secure token-based authentication
- Configurable token expiration
- Refresh token support
- Token validation middleware

### Role-Based Access Control
- Admin: Full system access
- Supplier: Company-specific operations
- Auditor: Read-only access
- Granular permission checking

### Rate Limiting
- Configurable request limits
- IP-based rate limiting
- Prevents abuse and DoS attacks

### Security Headers
- Helmet.js security headers
- CORS protection
- Content Security Policy
- XSS protection

## Health Monitoring

### Health Check Endpoints

```bash
# Basic health check
curl http://localhost:4000/health

# Detailed health check with service status
curl http://localhost:4000/health/detailed

# Individual service health
curl http://localhost:4000/health/services
```

### Service Status Monitoring

The API Gateway monitors the health of all integrated services:
- Schema Mapper Service
- Data Validator Service
- Hash Anchor Service
- Reporting Engine Service

## Development

### Scripts

```bash
# Development with hot reload
npm run dev

# Production start
npm start

# Run tests
npm test

# Lint code
npm run lint

# Fix linting issues
npm run lint:fix
```

### Project Structure

```
api-gateway/
├── src/
│   ├── app.js                 # Main application
│   ├── graphql/
│   │   ├── schema.js          # GraphQL schema definition
│   │   └── resolvers.js       # GraphQL resolvers
│   ├── middleware/
│   │   ├── auth.js            # Authentication middleware
│   │   └── errorHandler.js    # Error handling middleware
│   ├── models/
│   │   └── User.js            # User model
│   ├── routes/
│   │   ├── auth.js            # Authentication routes
│   │   └── health.js          # Health check routes
│   └── services/
│       └── serviceClients.js  # Service integration clients
├── package.json
├── env.example
└── README.md
```

## Error Handling

The API Gateway provides comprehensive error handling:

- **Authentication Errors**: 401 Unauthorized
- **Authorization Errors**: 403 Forbidden
- **Validation Errors**: 400 Bad Request
- **Service Errors**: 502 Bad Gateway
- **Internal Errors**: 500 Internal Server Error

All errors include:
- Error message
- Error code
- Timestamp
- Request ID (in development)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation

## Changelog

### Version 1.0.0
- Initial release
- GraphQL API Gateway
- JWT authentication
- Role-based access control
- Service integration
- Health monitoring
- Security features
