# Schema Mapper Microservice

A Node.js microservice that maps arbitrary JSON/CSV data to a structured ESG (Environmental, Social, and Governance) schema. The service provides REST API endpoints for data mapping and validation.

## Features

- **Data Mapping**: Convert JSON/CSV data to structured ESG schema
- **Schema Validation**: Validate input and output data using JSON Schema
- **REST API**: Clean REST endpoints for mapping and validation
- **File Upload Support**: Upload CSV/JSON files directly
- **Flexible Mapping**: Custom mapping rules for different data formats
- **Error Handling**: Comprehensive error handling and validation

## ESG Schema Structure

The service maps data to the following ESG schema:

```json
{
  "energy_use": {
    "value": 1000,
    "unit": "kWh",
    "source": "renewable"
  },
  "emission_tonnes": {
    "value": 0.5,
    "type": "CO2e",
    "scope": "1"
  },
  "supplier": {
    "name": "Example Corp",
    "id": "SUP001",
    "country": "USA",
    "certification": ["ISO 14001"]
  },
  "reporting_period": {
    "start_date": "2023-01-01",
    "end_date": "2023-12-31",
    "fiscal_year": "2023"
  }
}
```

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd schema-mapper
```

2. Install dependencies:
```bash
npm install
```

3. Start the service:
```bash
# Development mode
npm run dev

# Production mode
npm start
```

The service will start on port 3000 by default.

## API Endpoints

### Health Check
```
GET /api/health
```
Returns the service health status.

### Map Data (JSON)
```
POST /api/map
Content-Type: application/json

{
  "data": {
    "energy_consumption": "1000 kWh",
    "co2_emissions": "0.5 tonnes",
    "supplier_name": "Example Corp",
    "reporting_date": "2023"
  },
  "mapping_rules": {
    "energy_field": "energy_consumption",
    "emission_field": "co2_emissions",
    "supplier_field": "supplier_name",
    "date_field": "reporting_date"
  }
}
```

### Map Data (File Upload)
```
POST /api/map/file
Content-Type: multipart/form-data

file: [CSV or JSON file]
mapping_rules: [optional JSON string]
```

### Validate Data
```
POST /api/validate
Content-Type: application/json

{
  "data": {
    "energy_use": { "value": 1000, "unit": "kWh" },
    "emission_tonnes": { "value": 0.5, "type": "CO2e" },
    "supplier": { "name": "Example Corp" },
    "reporting_period": { "start_date": "2023-01-01", "end_date": "2023-12-31" }
  },
  "schema_type": "esg"
}
```

### Get Schema
```
GET /api/schema/esg
GET /api/schema/input
```

## Usage Examples

### Example 1: Map JSON Data

```bash
curl -X POST http://localhost:3000/api/map \
  -H "Content-Type: application/json" \
  -d '{
    "data": {
      "energy_consumption": "1500 kWh",
      "carbon_footprint": "0.75 tonnes CO2e",
      "vendor": "Green Energy Corp",
      "period": "2023-01-01 to 2023-12-31"
    }
  }'
```

### Example 2: Map CSV Data

```bash
curl -X POST http://localhost:3000/api/map \
  -H "Content-Type: application/json" \
  -d '{
    "data": "energy,emissions,supplier,date\n1000 kWh,0.5 tonnes,Example Corp,2023",
    "format": "csv"
  }'
```

### Example 3: Upload CSV File

```bash
curl -X POST http://localhost:3000/api/map/file \
  -F "file=@data.csv" \
  -F 'mapping_rules={"energy_field":"energy","emission_field":"emissions"}'
```

## Mapping Rules

You can customize the mapping by providing mapping rules:

```json
{
  "energy_field": ["energy", "consumption", "usage"],
  "emission_field": ["emission", "co2", "carbon"],
  "supplier_field": ["supplier", "vendor", "company"],
  "date_field": ["date", "period", "year"]
}
```

## Supported Data Formats

### Energy Units
- kWh, MWh, GWh
- TJ (Terajoules)
- BTU (British Thermal Units)

### Emission Types
- CO2, CO2e, CH4, N2O
- Scope: 1 (direct), 2 (indirect), 3 (value chain)

### Date Formats
- YYYY-MM-DD
- YYYY-MM-DD to YYYY-MM-DD (date ranges)
- YYYY (year only)

## Error Handling

The service provides detailed error messages for:
- Invalid input data
- Schema validation failures
- File upload errors
- Mapping errors

## Environment Variables

- `PORT`: Server port (default: 3000)
- `NODE_ENV`: Environment (development/production)
- `ALLOWED_ORIGINS`: Comma-separated list of allowed CORS origins

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Run tests
npm test
```

## License

MIT
