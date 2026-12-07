# ESG Reporting Engine

A Python microservice for generating ESG (Environmental, Social, Governance) reports in CSRD and SFDR formats from database data using Pandas for data processing.

## Features

- **ESG Data Processing**: Uses Pandas for efficient data analysis and processing
- **Multiple Report Templates**: Supports CSRD (Corporate Sustainability Reporting Directive) and SFDR (Sustainable Finance Disclosure Regulation) templates
- **Multiple Output Formats**: Generates reports in PDF and CSV formats
- **Version Management**: Comprehensive versioning system for report files
- **RESTful API**: FastAPI-based microservice with comprehensive endpoints
- **Database Integration**: PostgreSQL database with SQLAlchemy ORM
- **Template Selection**: Choose between CSRD and SFDR reporting standards

## Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   FastAPI       │    │   Data Processor │    │   Report        │
│   Endpoints     │───▶│   (Pandas)       │───▶│   Generator     │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   PostgreSQL    │    │   ESG Data       │    │   PDF/CSV       │
│   Database      │    │   Analysis       │    │   Reports       │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## Installation

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd reporting-engine
   ```

2. **Create virtual environment**:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Set up environment variables**:
   ```bash
   cp .env.example .env
   # Edit .env with your database configuration
   ```

5. **Set up database**:
   ```bash
   # Create database migrations
   alembic revision --autogenerate -m "Initial migration"
   alembic upgrade head
   ```

## Configuration

Create a `.env` file with the following variables:

```env
DATABASE_URL=postgresql://username:password@localhost:5432/esg_reporting
SECRET_KEY=your-secret-key-here
ENVIRONMENT=development
LOG_LEVEL=INFO
REPORT_OUTPUT_DIR=./reports
MAX_FILE_SIZE_MB=50
```

## Usage

### Starting the Service

```bash
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

The API will be available at `http://localhost:8000`

### API Documentation

- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## API Endpoints

### Company Management
- `POST /companies` - Create a new company
- `GET /companies` - List all companies
- `GET /companies/{company_id}` - Get company details

### ESG Data Management
- `POST /esg-data` - Create ESG data entry
- `GET /esg-data` - List ESG data with filtering
- `GET /esg-data/{esg_data_id}` - Get specific ESG data

### Report Generation
- `POST /reports/generate` - Generate ESG report
- `GET /reports` - List generated reports
- `GET /reports/{report_id}` - Get report details
- `GET /reports/{report_id}/download` - Download report file
- `DELETE /reports/{report_id}` - Delete report

### Version Management
- `GET /versioning/{company_id}/history` - Get version history
- `GET /versioning/{company_id}/latest` - Get latest version
- `GET /versioning/{company_id}/next` - Get next version number
- `GET /versioning/{company_id}/statistics` - Get version statistics
- `POST /versioning/{company_id}/cleanup` - Clean up old versions

### Data Analysis
- `GET /analysis/{company_id}/processed` - Get processed ESG data
- `GET /analysis/{company_id}/trends` - Get ESG trends

## Report Templates

### CSRD (Corporate Sustainability Reporting Directive)
- Comprehensive environmental, social, and governance metrics
- Compliance status indicators
- Performance trends analysis
- Executive summary with ESG scores

### SFDR (Sustainable Finance Disclosure Regulation)
- Sustainability risk assessment
- Principal adverse impacts (PAI) indicators
- Remuneration policy alignment
- Transparency and disclosure requirements

## Data Models

### Company
- Basic company information (name, ISIN, sector, country)

### ESG Data
- **Environmental**: Carbon footprint, energy consumption, renewable energy ratio, water consumption, waste, recycling
- **Social**: Employee count, diversity, safety incidents, training, community investment, customer satisfaction
- **Governance**: Board independence, executive compensation, audit quality, anti-corruption policies

### Report
- Report metadata (template type, version, file format, generation timestamp)

## Example Usage

### 1. Create a Company
```bash
curl -X POST "http://localhost:8000/companies" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Example Corp",
    "isin": "US1234567890",
    "sector": "Technology",
    "country": "United States"
  }'
```

### 2. Add ESG Data
```bash
curl -X POST "http://localhost:8000/esg-data" \
  -H "Content-Type: application/json" \
  -d '{
    "company_id": 1,
    "reporting_period": "2023-Q4",
    "carbon_footprint": 1250.5,
    "renewable_energy_ratio": 45.2,
    "diversity_ratio": 52.1,
    "board_independence": 75.0,
    "audit_quality_score": 85.0
  }'
```

### 3. Generate Report
```bash
curl -X POST "http://localhost:8000/reports/generate" \
  -H "Content-Type: application/json" \
  -d '{
    "company_id": 1,
    "template_type": "CSRD",
    "file_format": "PDF",
    "reporting_period": "2023-Q4"
  }'
```

## Version Management

The system includes comprehensive version management:

- **Automatic Versioning**: New reports automatically get incremented version numbers
- **Version History**: Track all versions of reports for a company
- **Branch Support**: Create version branches for testing (e.g., "1.0-beta")
- **Cleanup**: Archive old versions to maintain system performance

## Development

### Running Tests
```bash
pytest
```

### Database Migrations
```bash
# Create new migration
alembic revision --autogenerate -m "Description of changes"

# Apply migrations
alembic upgrade head

# Rollback migration
alembic downgrade -1
```

### Code Quality
```bash
# Format code
black app/

# Lint code
flake8 app/

# Type checking
mypy app/
```

## Docker Support

```dockerfile
FROM python:3.11-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .
EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions, please open an issue in the repository or contact the development team.
