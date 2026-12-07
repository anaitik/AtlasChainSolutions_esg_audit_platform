# ESG Platform API Gateway - API Documentation

## Overview

The ESG Platform API Gateway provides a unified GraphQL interface for accessing all ESG platform services. It includes JWT authentication, role-based access control, and comprehensive service aggregation.

## Base URL

```
http://localhost:4000
```

## Authentication

All GraphQL operations require authentication via JWT tokens. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

### Getting a Token

```bash
curl -X POST http://localhost:4000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@esgplatform.com",
    "password": "admin123"
  }'
```

## GraphQL Endpoint

### Endpoint
```
POST /graphql
```

### GraphiQL Interface (Development)
```
GET /graphql
```

## Schema Reference

### Types

#### User
```graphql
type User {
  id: ID!
  email: String!
  role: UserRole!
  companyId: Int
  createdAt: String!
  updatedAt: String!
}
```

#### UserRole
```graphql
enum UserRole {
  ADMIN
  SUPPLIER
  AUDITOR
}
```

#### AuthResponse
```graphql
type AuthResponse {
  message: String!
  user: User!
  accessToken: String!
  refreshToken: String!
  expiresIn: String!
}
```

#### MappingResult
```graphql
type MappingResult {
  success: Boolean!
  mappedData: JSON
  errors: [String!]
  warnings: [String!]
  processingTime: Float
}
```

#### ValidationResult
```graphql
type ValidationResult {
  recordId: String!
  score: Int!
  status: ValidationStatus!
  details: ValidationDetails
}

type ValidationDetails {
  completenessScore: Int!
  consistencyScore: Int!
  sourceReputationScore: Int!
  weights: ValidationWeights!
  validationTimestamp: String!
}

type ValidationWeights {
  completeness: Float!
  consistency: Float!
  sourceReputation: Float!
}

enum ValidationStatus {
  EXCELLENT
  GOOD
  FAIR
  POOR
  ERROR
}
```

#### AnchorResponse
```graphql
type AnchorResponse {
  success: Boolean!
  hash: String
  status: AnchorStatus!
  message: String!
  timestamp: String!
  guardianTxId: String
}

enum AnchorStatus {
  SUCCESS
  PARTIAL_SUCCESS
  FAILED
}
```

#### Company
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
```

#### ESGData
```graphql
type ESGData {
  id: ID!
  companyId: Int!
  reportingPeriod: String!
  carbonFootprint: Float
  energyConsumption: Float
  renewableEnergyRatio: Float
  waterConsumption: Float
  wasteGenerated: Float
  recyclingRate: Float
  employeeCount: Int
  diversityRatio: Float
  safetyIncidents: Int
  trainingHours: Float
  communityInvestment: Float
  customerSatisfaction: Float
  boardIndependence: Float
  executiveCompensationRatio: Float
  auditQualityScore: Float
  antiCorruptionPolicies: Boolean
  whistleblowerProtection: Boolean
  dataSource: String
  verificationStatus: String
  createdAt: String!
  updatedAt: String
}
```

#### Report
```graphql
type Report {
  id: ID!
  companyId: Int!
  templateType: TemplateType!
  version: String!
  fileFormat: FileFormat!
  filePath: String!
  fileSize: Int
  status: String!
  generatedAt: String!
}

enum TemplateType {
  CSRD
  SFDR
}

enum FileFormat {
  PDF
  CSV
}
```

## Queries

### Authentication Queries

#### me
Get current user information.

```graphql
query {
  me {
    id
    email
    role
    companyId
    createdAt
  }
}
```

**Response:**
```json
{
  "data": {
    "me": {
      "id": "1",
      "email": "admin@esgplatform.com",
      "role": "ADMIN",
      "companyId": null,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

#### users
Get all users (Admin only).

```graphql
query {
  users {
    id
    email
    role
    companyId
    createdAt
  }
}
```

### Schema Mapper Queries

#### getSchema
Get schema information for a specific type.

```graphql
query {
  getSchema(schemaType: "esg") {
    type
    version
    fields {
      name
      type
      required
      description
    }
    description
  }
}
```

### Hash Anchor Queries

#### getAnchoredRecord
Get an anchored record by hash.

```graphql
query {
  getAnchoredRecord(hash: "abc123...") {
    hash
    recordId
    companyId
    data
    timestamp
    guardianTxId
    status
  }
}
```

#### getAnchoredRecordsByCompany
Get all anchored records for a company.

```graphql
query {
  getAnchoredRecordsByCompany(companyId: "123") {
    hash
    recordId
    companyId
    data
    timestamp
    guardianTxId
    status
  }
}
```

### Reporting Engine Queries

#### companies
Get list of companies.

```graphql
query {
  companies(skip: 0, limit: 10) {
    id
    name
    isin
    sector
    country
    createdAt
  }
}
```

#### company
Get a specific company by ID.

```graphql
query {
  company(id: "1") {
    id
    name
    isin
    sector
    country
    createdAt
  }
}
```

#### esgData
Get ESG data with optional filtering.

```graphql
query {
  esgData(companyId: 1, reportingPeriod: "2023-Q4", skip: 0, limit: 10) {
    id
    companyId
    reportingPeriod
    carbonFootprint
    renewableEnergyRatio
    employeeCount
    diversityRatio
    createdAt
  }
}
```

#### reports
Get generated reports.

```graphql
query {
  reports(companyId: 1, templateType: CSRD, fileFormat: PDF) {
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
```

#### getProcessedESGData
Get processed ESG data for analysis.

```graphql
query {
  getProcessedESGData(companyId: 1, reportingPeriod: "2023-Q4", templateType: CSRD) {
    companyInfo
    environmentalMetrics
    socialMetrics
    governanceMetrics
    summaryScores
    trends
    complianceStatus
  }
}
```

#### getESGTrends
Get ESG trends for a company.

```graphql
query {
  getESGTrends(companyId: 1, periods: 4) {
    companyId
    periodsAnalyzed
    trends
  }
}
```

## Mutations

### Authentication Mutations

#### login
Authenticate user and get tokens.

```graphql
mutation {
  login(input: {
    email: "admin@esgplatform.com"
    password: "admin123"
  }) {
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
```

#### register
Register a new user (Admin only).

```graphql
mutation {
  register(input: {
    email: "newuser@example.com"
    password: "password123"
    role: SUPPLIER
    companyId: 1
  }) {
    id
    email
    role
    companyId
    createdAt
  }
}
```

#### refreshToken
Refresh access token using refresh token.

```graphql
mutation {
  refreshToken(input: {
    refreshToken: "your-refresh-token"
  }) {
    message
    accessToken
    expiresIn
  }
}
```

### Schema Mapper Mutations

#### mapData
Map data using schema mapper service.

```graphql
mutation {
  mapData(input: {
    data: {
      company: "Green Energy Corp"
      emissions: 150.5
      renewable_percentage: 85.2
    }
    mappingRules: {
      company: "company_name"
      emissions: "carbon_emissions"
      renewable_percentage: "renewable_energy_percentage"
    }
    format: "json"
  }) {
    success
    mappedData
    errors
    warnings
    processingTime
  }
}
```

#### validateData
Validate a single ESG record.

```graphql
mutation {
  validateData(input: {
    record: {
      record_id: "ESG-2024-001"
      company_name: "Green Energy Corp"
      carbon_emissions: 150.5
      renewable_energy_percentage: 85.2
      source: "verified_auditor"
    }
  }) {
    recordId
    score
    status
    details {
      completenessScore
      consistencyScore
      sourceReputationScore
      weights {
        completeness
        consistency
        sourceReputation
      }
    }
  }
}
```

#### validateBatch
Validate multiple ESG records.

```graphql
mutation {
  validateBatch(input: {
    records: [
      {
        record_id: "ESG-2024-001"
        company_name: "Green Energy Corp"
        carbon_emissions: 150.5
      },
      {
        record_id: "ESG-2024-002"
        company_name: "Solar Power Inc"
        carbon_emissions: 75.2
      }
    ]
  }) {
    recordId
    score
    status
  }
}
```

### Hash Anchor Mutations

#### anchorESGRecord
Anchor an ESG record to the blockchain.

```graphql
mutation {
  anchorESGRecord(input: {
    recordId: "ESG-2024-001"
    companyId: "123"
    data: {
      company_name: "Green Energy Corp"
      carbon_emissions: 150.5
      renewable_energy_percentage: 85.2
      reporting_date: "2024-01-15"
    }
  }) {
    success
    hash
    status
    message
    timestamp
    guardianTxId
  }
}
```

### Reporting Engine Mutations

#### createCompany
Create a new company.

```graphql
mutation {
  createCompany(input: {
    name: "Green Energy Corp"
    isin: "US1234567890"
    sector: "renewable_energy"
    country: "United States"
  }) {
    id
    name
    isin
    sector
    country
    createdAt
  }
}
```

#### createESGData
Create new ESG data entry.

```graphql
mutation {
  createESGData(input: {
    companyId: 1
    reportingPeriod: "2023-Q4"
    carbonFootprint: 150.5
    renewableEnergyRatio: 85.2
    employeeCount: 500
    diversityRatio: 0.78
    dataSource: "internal_systems"
    verificationStatus: "verified"
  }) {
    id
    companyId
    reportingPeriod
    carbonFootprint
    renewableEnergyRatio
    employeeCount
    diversityRatio
    createdAt
  }
}
```

#### generateReport
Generate an ESG report.

```graphql
mutation {
  generateReport(input: {
    companyId: 1
    templateType: CSRD
    fileFormat: PDF
    reportingPeriod: "2023-Q4"
    version: "1.0"
  }) {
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
```

#### deleteReport
Delete a report.

```graphql
mutation {
  deleteReport(id: "1")
}
```

## Error Handling

### Error Format

All GraphQL errors follow this format:

```json
{
  "errors": [
    {
      "message": "Error description",
      "locations": [
        {
          "line": 2,
          "column": 3
        }
      ],
      "path": ["fieldName"],
      "extensions": {
        "code": "ERROR_CODE",
        "timestamp": "2024-01-01T00:00:00.000Z"
      }
    }
  ]
}
```

### Common Error Codes

- `UNAUTHENTICATED`: Authentication required
- `FORBIDDEN`: Insufficient permissions
- `VALIDATION_ERROR`: Input validation failed
- `SERVICE_ERROR`: External service error
- `INTERNAL_ERROR`: Internal server error

### HTTP Status Codes

- `200`: Success
- `400`: Bad Request (validation errors)
- `401`: Unauthorized (authentication required)
- `403`: Forbidden (insufficient permissions)
- `500`: Internal Server Error

## Rate Limiting

The API Gateway implements rate limiting:

- **Window**: 15 minutes (configurable)
- **Limit**: 100 requests per IP (configurable)
- **Headers**: Rate limit information included in response headers

### Rate Limit Headers

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1640995200
```

## Examples

### Complete Workflow Example

1. **Login**
```bash
curl -X POST http://localhost:4000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@esgplatform.com", "password": "admin123"}'
```

2. **Map ESG Data**
```bash
curl -X POST http://localhost:4000/graphql \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation { mapData(input: { data: { company: \"Green Corp\", emissions: 150.5 }, mappingRules: { company: \"company_name\", emissions: \"carbon_emissions\" } }) { success mappedData } }"
  }'
```

3. **Validate Data**
```bash
curl -X POST http://localhost:4000/graphql \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation { validateData(input: { record: { record_id: \"ESG-001\", company_name: \"Green Corp\", carbon_emissions: 150.5 } }) { recordId score status } }"
  }'
```

4. **Anchor Record**
```bash
curl -X POST http://localhost:4000/graphql \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation { anchorESGRecord(input: { recordId: \"ESG-001\", companyId: \"123\", data: { company_name: \"Green Corp\", carbon_emissions: 150.5 } }) { success hash status } }"
  }'
```

5. **Generate Report**
```bash
curl -X POST http://localhost:4000/graphql \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation { generateReport(input: { companyId: 1, templateType: CSRD, fileFormat: PDF, reportingPeriod: \"2023-Q4\" }) { id filePath status } }"
  }'
```

## Testing

Use the provided test script to verify API functionality:

```bash
node test-api.js
```

Or test individual endpoints:

```bash
# Health check
curl http://localhost:4000/health

# Detailed health check
curl http://localhost:4000/health/detailed

# Service health
curl http://localhost:4000/health/services
```
