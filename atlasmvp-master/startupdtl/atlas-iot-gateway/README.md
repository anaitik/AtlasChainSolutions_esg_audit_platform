# Atlas IoT Gateway

A comprehensive Python FastAPI service for ingesting IoT data with validation, digital signature verification, and real-time processing capabilities.

## Features

- **IoT Data Ingestion**: RESTful API endpoints for single and batch IoT event processing
- **JSON Schema Validation**: Comprehensive validation of IoT data structure and content
- **Digital Signature Verification**: RSA-based signature verification for data integrity
- **Kafka Integration**: Automatic publishing of validated events to Kafka topics
- **MQTT Support**: Real-time sensor data ingestion via MQTT protocol
- **Health Monitoring**: Built-in health checks for all services
- **Docker Support**: Complete containerization with Docker Compose

## Architecture

```
IoT Devices → MQTT → Atlas IoT Gateway → Kafka → Downstream Systems
     ↓
REST API → Validation → Signature Verification → Kafka
```

## Quick Start

### Prerequisites

- Python 3.11+
- Docker and Docker Compose
- Kafka (included in docker-compose)
- MQTT Broker (included in docker-compose)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd atlas-iot-gateway
   ```

2. **Generate RSA key pair for digital signatures**
   ```bash
   python scripts/generate_keys.py
   ```

3. **Start the services with Docker Compose**
   ```bash
   docker-compose up -d
   ```

4. **Verify the service is running**
   ```bash
   curl http://localhost:8000/health
   ```

### Manual Installation

1. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

2. **Generate keys**
   ```bash
   python scripts/generate_keys.py
   ```

3. **Start Kafka and MQTT broker**
   ```bash
   docker-compose up -d kafka mqtt-broker
   ```

4. **Run the application**
   ```bash
   python main.py
   ```

## API Endpoints

### Health Check
```http
GET /health
```

### Single Event Ingestion
```http
POST /api/v1/events
Content-Type: application/json

{
  "device_id": "sensor_001",
  "event_type": "sensor_reading",
  "timestamp": "2024-01-01T12:00:00Z",
  "metrics": {
    "temperature": 25.5,
    "humidity": 60.0,
    "pressure": 1013.25
  },
  "location": {
    "latitude": 40.7128,
    "longitude": -74.0060
  },
  "metadata": {
    "firmware_version": "1.2.3"
  },
  "signature": "base64_encoded_signature"
}
```

### Batch Event Ingestion
```http
POST /api/v1/events/batch
Content-Type: application/json

[
  {
    "device_id": "sensor_001",
    "event_type": "sensor_reading",
    "metrics": {"temperature": 25.5}
  },
  {
    "device_id": "sensor_002", 
    "event_type": "sensor_reading",
    "metrics": {"humidity": 60.0}
  }
]
```

### Raw Data Ingestion
```http
POST /api/v1/events/raw
Content-Type: application/json

{
  "device_id": "raw_sensor_001",
  "event_type": "alarm",
  "metrics": {
    "temperature": 85.0,
    "alarm_type": "high_temperature"
  }
}
```

## Configuration

The service can be configured using environment variables or a `.env` file:

```env
# Kafka Configuration
KAFKA_BOOTSTRAP_SERVERS=localhost:9092
KAFKA_TOPIC_IOT_EVENTS=iot_events
KAFKA_SECURITY_PROTOCOL=PLAINTEXT

# MQTT Configuration
MQTT_BROKER_HOST=localhost
MQTT_BROKER_PORT=1883
MQTT_TOPIC_SENSORS=sensors/+
MQTT_USERNAME=
MQTT_PASSWORD=

# Digital Signature Configuration
SIGNATURE_ALGORITHM=RS256
PUBLIC_KEY_PATH=keys/public_key.pem
VERIFY_SIGNATURES=true

# API Configuration
API_HOST=0.0.0.0
API_PORT=8000
LOG_LEVEL=INFO
```

## IoT Data Schema

The service validates IoT events against the following JSON schema:

```json
{
  "type": "object",
  "required": ["device_id", "event_type", "metrics"],
  "properties": {
    "device_id": {
      "type": "string",
      "minLength": 1,
      "maxLength": 100,
      "pattern": "^[a-zA-Z0-9_-]+$"
    },
    "event_type": {
      "type": "string",
      "enum": [
        "sensor_reading", "alarm", "status_update",
        "heartbeat", "configuration_change", "error"
      ]
    },
    "timestamp": {
      "type": "string",
      "format": "date-time"
    },
    "metrics": {
      "type": "object",
      "properties": {
        "temperature": {"type": "number", "minimum": -273.15},
        "humidity": {"type": "number", "minimum": 0, "maximum": 100},
        "pressure": {"type": "number", "minimum": 0},
        "voltage": {"type": "number", "minimum": 0},
        "current": {"type": "number"},
        "power": {"type": "number", "minimum": 0},
        "signal_strength": {"type": "integer", "minimum": -120, "maximum": 0},
        "battery_level": {"type": "number", "minimum": 0, "maximum": 100},
        "custom_metrics": {
          "type": "object",
          "additionalProperties": true
        }
      }
    },
    "location": {
      "type": "object",
      "properties": {
        "latitude": {"type": "number", "minimum": -90, "maximum": 90},
        "longitude": {"type": "number", "minimum": -180, "maximum": 180},
        "altitude": {"type": "number"}
      },
      "required": ["latitude", "longitude"]
    },
    "metadata": {
      "type": "object",
      "additionalProperties": true
    },
    "signature": {
      "type": "string"
    }
  }
}
```

## MQTT Integration

The service automatically subscribes to MQTT topics and processes incoming sensor data:

- **Topic Pattern**: `sensors/+` (configurable)
- **Message Format**: JSON or simple values
- **Device ID Extraction**: From topic structure (e.g., `sensors/device_001/temperature`)

### Example MQTT Messages

```json
// JSON format
{
  "temperature": 25.5,
  "humidity": 60.0,
  "timestamp": "2024-01-01T12:00:00Z"
}

// Simple value format
25.5
```

## Digital Signatures

The service supports RSA-based digital signature verification:

1. **Key Generation**: Use `scripts/generate_keys.py` to create key pairs
2. **Signature Algorithm**: RS256 (RSA with SHA-256)
3. **Payload Hashing**: SHA-256 hash of sorted JSON payload
4. **Signature Format**: Base64 encoded

### Signature Verification Process

1. Extract signature from IoT event
2. Create SHA-256 hash of payload (excluding signature)
3. Verify signature using public key
4. Reject events with invalid signatures

## Testing

Run the comprehensive test suite:

```bash
python scripts/test_client.py
```

The test client will:
- Test health check endpoint
- Test single event ingestion
- Test batch event processing
- Test raw data ingestion
- Test MQTT message publishing

## Monitoring

### Health Check
```bash
curl http://localhost:8000/health
```

### Metrics
```bash
curl http://localhost:8000/api/v1/metrics
```

### Kafka UI
Access Kafka UI at http://localhost:8080 for monitoring Kafka topics and messages.

## Development

### Project Structure
```
atlas-iot-gateway/
├── main.py                 # FastAPI application
├── config.py              # Configuration management
├── models.py              # Pydantic models
├── validators.py          # JSON schema validation
├── signature_verifier.py  # Digital signature verification
├── kafka_producer.py      # Kafka integration
├── mqtt_client.py         # MQTT client
├── requirements.txt       # Python dependencies
├── docker-compose.yml     # Docker services
├── Dockerfile            # Container definition
├── mosquitto.conf        # MQTT broker config
├── scripts/
│   ├── generate_keys.py  # Key generation
│   └── test_client.py    # Test client
└── keys/                 # RSA key storage
```

### Adding New Features

1. **New Event Types**: Update the schema in `validators.py`
2. **New Metrics**: Extend the `IoTMetrics` model in `models.py`
3. **New Endpoints**: Add routes in `main.py`
4. **New Validators**: Extend the `IoTDataValidator` class

## Security Considerations

- **Private Keys**: Keep private keys secure and never commit them to version control
- **Network Security**: Use TLS/SSL for production deployments
- **Authentication**: Implement proper authentication for production use
- **Rate Limiting**: Consider implementing rate limiting for API endpoints
- **Input Validation**: All inputs are validated against JSON schemas

## Production Deployment

1. **Environment Variables**: Set production configuration
2. **SSL/TLS**: Configure HTTPS for API endpoints
3. **Authentication**: Implement API authentication
4. **Monitoring**: Set up proper logging and monitoring
5. **Scaling**: Use load balancers and multiple instances
6. **Backup**: Implement proper backup strategies for Kafka and databases

## License

This project is licensed under the MIT License.

## Support

For issues and questions, please create an issue in the project repository.

