"""Configuration management for Atlas IoT Gateway."""

import os
from typing import Optional
from pydantic import BaseSettings


class Settings(BaseSettings):
    """Application settings."""
    
    # Kafka Configuration
    kafka_bootstrap_servers: str = "localhost:9092"
    kafka_topic_iot_events: str = "iot_events"
    kafka_security_protocol: str = "PLAINTEXT"
    
    # MQTT Configuration
    mqtt_broker_host: str = "localhost"
    mqtt_broker_port: int = 1883
    mqtt_topic_sensors: str = "sensors/+"
    mqtt_username: Optional[str] = None
    mqtt_password: Optional[str] = None
    
    # Digital Signature Configuration
    signature_algorithm: str = "RS256"
    public_key_path: str = "keys/public_key.pem"
    verify_signatures: bool = True
    
    # API Configuration
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    log_level: str = "INFO"
    
    # Security
    secret_key: str = "your-secret-key-here"
    
    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()

