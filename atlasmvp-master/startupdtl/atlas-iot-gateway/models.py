"""Pydantic models for IoT data validation."""

from datetime import datetime
from typing import Dict, Any, Optional, List
from pydantic import BaseModel, Field, validator
import json


class IoTMetrics(BaseModel):
    """IoT metrics data model."""
    
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    pressure: Optional[float] = None
    voltage: Optional[float] = None
    current: Optional[float] = None
    power: Optional[float] = None
    signal_strength: Optional[int] = None
    battery_level: Optional[float] = None
    custom_metrics: Optional[Dict[str, Any]] = None


class IoTEvent(BaseModel):
    """IoT event data model."""
    
    device_id: str = Field(..., min_length=1, max_length=100)
    event_type: str = Field(..., min_length=1, max_length=50)
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    metrics: IoTMetrics
    location: Optional[Dict[str, float]] = None
    metadata: Optional[Dict[str, Any]] = None
    signature: Optional[str] = None
    
    @validator('event_type')
    def validate_event_type(cls, v):
        """Validate event type."""
        allowed_types = [
            'sensor_reading', 'alarm', 'status_update', 
            'heartbeat', 'configuration_change', 'error'
        ]
        if v not in allowed_types:
            raise ValueError(f'Event type must be one of: {allowed_types}')
        return v
    
    @validator('location')
    def validate_location(cls, v):
        """Validate location coordinates."""
        if v is not None:
            required_keys = ['latitude', 'longitude']
            if not all(key in v for key in required_keys):
                raise ValueError('Location must contain latitude and longitude')
            
            lat, lon = v['latitude'], v['longitude']
            if not (-90 <= lat <= 90):
                raise ValueError('Latitude must be between -90 and 90')
            if not (-180 <= lon <= 180):
                raise ValueError('Longitude must be between -180 and 180')
        return v


class IoTEventResponse(BaseModel):
    """Response model for IoT event processing."""
    
    success: bool
    message: str
    event_id: Optional[str] = None
    processed_at: datetime = Field(default_factory=datetime.utcnow)


class HealthCheck(BaseModel):
    """Health check response model."""
    
    status: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    services: Dict[str, str]

