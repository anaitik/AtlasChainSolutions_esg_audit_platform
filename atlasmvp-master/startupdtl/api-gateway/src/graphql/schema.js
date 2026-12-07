const { buildSchema } = require('graphql');

const typeDefs = `
  # User types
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

  # Authentication types
  type AuthResponse {
    message: String!
    user: User!
    accessToken: String!
    refreshToken: String!
    expiresIn: String!
  }

  type TokenResponse {
    message: String!
    accessToken: String!
    expiresIn: String!
  }

  # Schema Mapper types
  type MappingResult {
    success: Boolean!
    mappedData: JSON
    errors: [String!]
    warnings: [String!]
    processingTime: Float
  }

  type SchemaInfo {
    type: String!
    version: String!
    fields: [SchemaField!]!
    description: String
  }

  type SchemaField {
    name: String!
    type: String!
    required: Boolean!
    description: String
  }

  # Data Validator types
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

  # Hash Anchor types
  type AnchorResponse {
    success: Boolean!
    hash: String
    status: AnchorStatus!
    message: String!
    timestamp: String!
    guardianTxId: String
  }

  type AnchoredRecord {
    hash: String!
    recordId: String!
    companyId: String!
    data: JSON!
    timestamp: String!
    guardianTxId: String
    status: String!
  }

  enum AnchorStatus {
    SUCCESS
    PARTIAL_SUCCESS
    FAILED
  }

  # Reporting Engine types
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

  type ProcessedESGData {
    companyInfo: JSON!
    environmentalMetrics: JSON!
    socialMetrics: JSON!
    governanceMetrics: JSON!
    summaryScores: JSON!
    trends: JSON!
    complianceStatus: JSON!
  }

  type ESGTrends {
    companyId: Int!
    periodsAnalyzed: Int!
    trends: JSON!
  }

  # Input types
  input LoginInput {
    email: String!
    password: String!
  }

  input RegisterInput {
    email: String!
    password: String!
    role: UserRole = SUPPLIER
    companyId: Int
  }

  input RefreshTokenInput {
    refreshToken: String!
  }

  input MappingInput {
    data: JSON!
    mappingRules: JSON
    format: String = "json"
  }

  input ValidationInput {
    record: JSON!
  }

  input BatchValidationInput {
    records: [JSON!]!
  }

  input AnchorInput {
    recordId: String!
    companyId: String!
    data: JSON!
  }

  input CompanyInput {
    name: String!
    isin: String!
    sector: String!
    country: String!
  }

  input ESGDataInput {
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
  }

  input ReportRequestInput {
    companyId: Int!
    templateType: TemplateType!
    fileFormat: FileFormat!
    reportingPeriod: String!
    version: String = "1.0"
  }

  # Root types
  type Query {
    # User queries
    me: User!
    users: [User!]! # Admin only
    
    # Schema Mapper queries
    getSchema(schemaType: String!): SchemaInfo!
    
    # Hash Anchor queries
    getAnchoredRecord(hash: String!): AnchoredRecord!
    getAnchoredRecordsByCompany(companyId: String!): [AnchoredRecord!]!
    
    # Reporting Engine queries
    companies(skip: Int = 0, limit: Int = 100): [Company!]!
    company(id: ID!): Company!
    esgData(companyId: Int, reportingPeriod: String, skip: Int = 0, limit: Int = 100): [ESGData!]!
    esgDataById(id: ID!): ESGData!
    reports(companyId: Int, templateType: TemplateType, fileFormat: FileFormat, skip: Int = 0, limit: Int = 100): [Report!]!
    report(id: ID!): Report!
    getProcessedESGData(companyId: Int!, reportingPeriod: String!, templateType: TemplateType!): ProcessedESGData!
    getESGTrends(companyId: Int!, periods: Int = 4): ESGTrends!
    getVersionHistory(companyId: Int!, templateType: TemplateType): JSON!
    getLatestVersion(companyId: Int!, templateType: TemplateType!): JSON!
    getNextVersion(companyId: Int!, templateType: TemplateType!): JSON!
    getVersionStatistics(companyId: Int!): JSON!
  }

  type Mutation {
    # Authentication mutations
    login(input: LoginInput!): AuthResponse!
    register(input: RegisterInput!): User! # Admin only
    refreshToken(input: RefreshTokenInput!): TokenResponse!
    
    # Schema Mapper mutations
    mapData(input: MappingInput!): MappingResult!
    validateData(input: ValidationInput!): ValidationResult!
    validateBatch(input: BatchValidationInput!): [ValidationResult!]!
    
    # Hash Anchor mutations
    anchorESGRecord(input: AnchorInput!): AnchorResponse!
    
    # Reporting Engine mutations
    createCompany(input: CompanyInput!): Company!
    createESGData(input: ESGDataInput!): ESGData!
    generateReport(input: ReportRequestInput!): Report!
    deleteReport(id: ID!): Boolean!
    cleanupOldVersions(companyId: Int!, keepVersions: Int = 5): JSON!
  }
`;

const schema = buildSchema(typeDefs);

module.exports = { schema };