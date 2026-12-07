# Hash Anchor Service

A Go-based microservice that processes ESG (Environmental, Social, and Governance) JSON records, computes SHA256 hashes, stores them in PostgreSQL, and anchors them to Hedera Testnet via the Guardian SDK.

## Features

- **ESG Record Processing**: Accepts ESG JSON records via REST API
- **SHA256 Hashing**: Computes deterministic hashes for data integrity
- **PostgreSQL Storage**: Persistent storage with timestamps and metadata
- **Hedera Integration**: Anchors hashes to Hedera Testnet blockchain
- **RESTful API**: Clean HTTP endpoints for all operations
- **Docker Support**: Containerized deployment with Docker Compose

## API Endpoints

### POST /anchor
Anchors an ESG record to the blockchain.

**Request Body:**
```json
{
  "company_id": "COMP001",
  "report_date": "2024-01-01",
  "esg_data": {
    "environmental": {
      "carbon_emissions": 1000,
      "renewable_energy_percentage": 75
    },
    "social": {
      "employee_satisfaction": 8.5,
      "diversity_index": 0.7
    },
    "governance": {
      "board_independence": 0.8,
      "audit_quality": "high"
    }
  },
  "metadata": {
    "reporting_standard": "GRI",
    "verification_status": "verified"
  }
}
```

**Response:**
```json
{
  "id": "uuid",
  "hash": "sha256_hash",
  "hedera_tx_id": "0.0.123456@1703123456.123456789",
  "block_hash": "0x1234...",
  "status": "success",
  "message": "Record successfully anchored to Hedera Testnet"
}
```

### GET /anchor/:hash
Retrieves an anchored record by its hash.

### GET /anchor/company/:company_id
Retrieves all anchored records for a specific company.

### GET /health
Health check endpoint.

## Configuration

Copy `env.example` to `.env` and configure the following variables:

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
```

## Quick Start

### Using Docker Compose (Recommended)

1. Clone the repository
2. Copy `env.example` to `.env` and configure your Hedera credentials
3. Run the service:

```bash
docker-compose up -d
```

The service will be available at `http://localhost:8080`

### Manual Setup

1. Install Go 1.21+
2. Install PostgreSQL
3. Set up environment variables
4. Run the service:

```bash
go mod download
go run main.go
```

## Database Schema

The service creates the following table structure:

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

## Hedera Integration

The service integrates with Hedera Testnet using the Guardian SDK. Currently, it includes a mock implementation for demonstration purposes. To use with real Hedera:

1. Obtain Hedera Testnet credentials
2. Set up a Hedera topic for message submission
3. Replace the mock implementation in `guardian_service.go` with actual Guardian SDK calls

## Development

### Project Structure

```
hash-anchor/
├── main.go                 # Application entry point
├── internal/
│   ├── config/            # Configuration management
│   ├── database/          # Database connection and repository
│   ├── handler/           # HTTP request handlers
│   ├── models/            # Data models
│   └── service/           # Business logic services
├── Dockerfile
├── docker-compose.yml
└── README.md
```

### Running Tests

```bash
go test ./...
```

### Building

```bash
go build -o hash-anchor main.go
```

## License

MIT License
