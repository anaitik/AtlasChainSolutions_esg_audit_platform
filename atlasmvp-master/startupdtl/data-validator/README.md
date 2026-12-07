# ESG Data Validator Service

A Python service that scores incoming ESG (Environmental, Social, Governance) records on a scale of 0-100 based on completeness, consistency, and source reputation. The validation rules are defined in a flexible YAML configuration file.

## Features

- **Completeness Scoring**: Validates presence of required fields
- **Consistency Scoring**: Validates data types, formats, and constraints
- **Source Reputation Scoring**: Assigns trust scores based on data source
- **Configurable Rules**: YAML-based ruleset for easy customization
- **Batch Processing**: Validate multiple records at once
- **Detailed Results**: Comprehensive validation details and scoring breakdown

## Installation

1. Clone or download the repository
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

## Usage

### Basic Usage

```python
from data_validator import ESGDataValidator

# Initialize validator with ruleset
validator = ESGDataValidator('esg_ruleset.yaml')

# Sample ESG record
record = {
    "record_id": "ESG-2024-001",
    "company_name": "Green Energy Corp",
    "carbon_emissions": 150.5,
    "renewable_energy_percentage": 85.2,
    "employee_satisfaction_score": 4.2,
    "diversity_index": 0.78,
    "governance_score": 92,
    "source": "verified_auditor",
    "reporting_date": "2024-01-15",
    "industry": "renewable_energy"
}

# Validate record
result = validator.validate_record(record)

# Output format
output = {
    "record_id": result.record_id,
    "score": result.score,
    "status": result.status
}
print(output)
# {"record_id": "ESG-2024-001", "score": 87, "status": "good"}
```

### Batch Processing

```python
# Validate multiple records
records = [record1, record2, record3]
results = validator.validate_batch(records)

for result in results:
    print(f"Record {result.record_id}: Score {result.score}, Status {result.status}")
```

### Command Line Usage

```bash
python data_validator.py
```

## Configuration

The validation rules are defined in `esg_ruleset.yaml`. You can customize:

### Scoring Weights
```yaml
weights:
  completeness: 0.4      # 40% weight
  consistency: 0.4       # 40% weight  
  source_reputation: 0.2 # 20% weight
```

### Required Fields
```yaml
completeness:
  required_fields:
    - record_id
    - company_name
    - carbon_emissions
    # ... more fields
```

### Field Validation Rules
```yaml
consistency:
  field_rules:
    carbon_emissions:
      type: float
      constraints:
        min: 0
        max: 10000
```

### Source Reputation Scores
```yaml
source_reputation:
  reputation_scores:
    verified_auditor: 95
    government_data: 90
    company_report: 70
    # ... more sources
```

## Output Format

The service returns results in the requested format:

```json
{
  "record_id": "ESG-2024-001",
  "score": 87,
  "status": "good"
}
```

### Status Levels
- **excellent**: Score ≥ 90
- **good**: Score ≥ 75
- **fair**: Score ≥ 60
- **poor**: Score < 60

## Validation Dimensions

### 1. Completeness (40% weight)
- Checks for presence of required fields
- Non-empty values for critical data points
- Configurable required field list

### 2. Consistency (40% weight)
- Data type validation (string, integer, float, boolean, date)
- Format validation using regex patterns
- Value constraints (min/max, enum values, string length)
- Cross-field validation rules

### 3. Source Reputation (20% weight)
- Trust scores based on data source
- Configurable reputation mapping
- Default scores for unknown sources

## Example ESG Record Structure

```json
{
  "record_id": "ESG-2024-001",
  "company_name": "Green Energy Corp",
  "carbon_emissions": 150.5,
  "renewable_energy_percentage": 85.2,
  "employee_satisfaction_score": 4.2,
  "diversity_index": 0.78,
  "governance_score": 92,
  "source": "verified_auditor",
  "reporting_date": "2024-01-15",
  "industry": "renewable_energy"
}
```

## Customization

### Adding New Fields
1. Add field to `required_fields` in completeness section
2. Add validation rules in `field_rules` under consistency
3. Update example records and documentation

### Modifying Scoring
1. Adjust weights in the `weights` section
2. Modify reputation scores in `source_reputation`
3. Change status thresholds in `status_thresholds`

### Adding New Data Sources
1. Add source to `enum` constraint for source field
2. Assign reputation score in `reputation_scores`

## Error Handling

The service includes comprehensive error handling:
- Invalid YAML configuration files
- Missing required fields
- Malformed data types
- Invalid regex patterns
- File I/O errors

## Logging

The service uses Python's logging module with INFO level by default. Logs include:
- Configuration loading status
- Validation errors
- Batch processing progress

## Testing

Run the example to test the service:

```bash
python data_validator.py
```

This will validate a sample ESG record and display the results.

## License

This project is open source and available under the MIT License.


