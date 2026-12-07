"""JSON schema validation for IoT data."""

import json
import jsonschema
from typing import Dict, Any, Optional
from jsonschema import validate, ValidationError
import structlog

logger = structlog.get_logger()


class IoTDataValidator:
    """Validator for IoT data using JSON Schema."""
    
    def __init__(self):
        self.schema = self._get_iot_schema()
    
    def _get_iot_schema(self) -> Dict[str, Any]:
        """Get the JSON schema for IoT events."""
        return {
            "$schema": "http://json-schema.org/draft-07/schema#",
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
                            "additionalProperties": True
                        }
                    },
                    "additionalProperties": False
                },
                "location": {
                    "type": "object",
                    "properties": {
                        "latitude": {"type": "number", "minimum": -90, "maximum": 90},
                        "longitude": {"type": "number", "minimum": -180, "maximum": 180},
                        "altitude": {"type": "number"}
                    },
                    "required": ["latitude", "longitude"],
                    "additionalProperties": False
                },
                "metadata": {
                    "type": "object",
                    "additionalProperties": True
                },
                "signature": {
                    "type": "string"
                }
            },
            "additionalProperties": False
        }
    
    def validate_iot_data(self, data: Dict[str, Any]) -> tuple[bool, Optional[str]]:
        """
        Validate IoT data against JSON schema.
        
        Args:
            data: IoT data dictionary to validate
            
        Returns:
            Tuple of (is_valid, error_message)
        """
        try:
            validate(instance=data, schema=self.schema)
            logger.info("IoT data validation successful", device_id=data.get("device_id"))
            return True, None
        except ValidationError as e:
            error_msg = f"Validation error: {e.message} at path: {'.'.join(str(p) for p in e.absolute_path)}"
            logger.error("IoT data validation failed", error=error_msg, data=data)
            return False, error_msg
        except Exception as e:
            error_msg = f"Unexpected validation error: {str(e)}"
            logger.error("Unexpected validation error", error=error_msg, data=data)
            return False, error_msg
    
    def validate_json_string(self, json_string: str) -> tuple[bool, Optional[Dict[str, Any]], Optional[str]]:
        """
        Validate JSON string and return parsed data.
        
        Args:
            json_string: JSON string to validate and parse
            
        Returns:
            Tuple of (is_valid, parsed_data, error_message)
        """
        try:
            data = json.loads(json_string)
            is_valid, error_msg = self.validate_iot_data(data)
            return is_valid, data if is_valid else None, error_msg
        except json.JSONDecodeError as e:
            error_msg = f"Invalid JSON: {str(e)}"
            logger.error("JSON parsing failed", error=error_msg)
            return False, None, error_msg
        except Exception as e:
            error_msg = f"Unexpected error parsing JSON: {str(e)}"
            logger.error("Unexpected JSON parsing error", error=error_msg)
            return False, None, error_msg


# Global validator instance
iot_validator = IoTDataValidator()

