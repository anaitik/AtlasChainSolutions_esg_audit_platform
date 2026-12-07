"""MQTT client for real-time sensor data ingestion."""

import json
import asyncio
import re
from datetime import datetime, timezone
from typing import Dict, Any, Optional, Callable
import asyncio_mqtt
import structlog
from config import settings
from validators import iot_validator
from signature_verifier import signature_verifier
from kafka_producer import kafka_producer

logger = structlog.get_logger()


class IoTMQTTClient:
    """MQTT client for real-time IoT sensor data."""
    
    def __init__(self):
        self.client = None
        self.is_connected = False
        self.message_handler: Optional[Callable] = None
        self._running = False
    
    async def connect(self):
        """Connect to MQTT broker."""
        try:
            client_options = {
                'hostname': settings.mqtt_broker_host,
                'port': settings.mqtt_broker_port,
            }
            
            # Add authentication if provided
            if settings.mqtt_username and settings.mqtt_password:
                client_options.update({
                    'username': settings.mqtt_username,
                    'password': settings.mqtt_password
                })
            
            self.client = asyncio_mqtt.Client(**client_options)
            await self.client.connect()
            self.is_connected = True
            
            logger.info("Connected to MQTT broker",
                       host=settings.mqtt_broker_host,
                       port=settings.mqtt_broker_port)
            
        except Exception as e:
            logger.error("Failed to connect to MQTT broker", error=str(e))
            self.is_connected = False
            raise
    
    async def disconnect(self):
        """Disconnect from MQTT broker."""
        if self.client and self.is_connected:
            await self.client.disconnect()
            self.is_connected = False
            logger.info("Disconnected from MQTT broker")
    
    def _extract_device_id_from_topic(self, topic: str) -> str:
        """
        Extract device ID from MQTT topic.
        
        Args:
            topic: MQTT topic string
            
        Returns:
            Extracted device ID
        """
        # Extract device ID from topic like "sensors/device_001/temperature"
        parts = topic.split('/')
        if len(parts) >= 2:
            return parts[1]  # Return the device ID part
        return "unknown_device"
    
    def _parse_sensor_data(self, topic: str, payload: bytes) -> Optional[Dict[str, Any]]:
        """
        Parse sensor data from MQTT message.
        
        Args:
            topic: MQTT topic
            payload: Message payload
            
        Returns:
            Parsed IoT event data or None if parsing fails
        """
        try:
            # Decode payload
            payload_str = payload.decode('utf-8')
            
            # Try to parse as JSON
            try:
                data = json.loads(payload_str)
            except json.JSONDecodeError:
                # If not JSON, treat as simple sensor reading
                try:
                    value = float(payload_str)
                    data = {"value": value}
                except ValueError:
                    data = {"raw_data": payload_str}
            
            # Extract device ID from topic
            device_id = self._extract_device_id_from_topic(topic)
            
            # Determine event type based on topic
            if "alarm" in topic.lower():
                event_type = "alarm"
            elif "status" in topic.lower():
                event_type = "status_update"
            elif "heartbeat" in topic.lower():
                event_type = "heartbeat"
            else:
                event_type = "sensor_reading"
            
            # Create IoT event structure
            iot_event = {
                "device_id": device_id,
                "event_type": event_type,
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "metrics": data,
                "metadata": {
                    "source": "mqtt",
                    "topic": topic,
                    "received_at": datetime.now(timezone.utc).isoformat()
                }
            }
            
            return iot_event
            
        except Exception as e:
            logger.error("Failed to parse sensor data",
                        topic=topic,
                        payload=payload_str if 'payload_str' in locals() else str(payload),
                        error=str(e))
            return None
    
    async def _process_mqtt_message(self, topic: str, payload: bytes):
        """
        Process incoming MQTT message.
        
        Args:
            topic: MQTT topic
            payload: Message payload
        """
        try:
            # Parse sensor data
            iot_event = self._parse_sensor_data(topic, payload)
            if not iot_event:
                return
            
            device_id = iot_event.get("device_id", "unknown")
            
            # Validate IoT data
            is_valid, error_msg = iot_validator.validate_iot_data(iot_event)
            if not is_valid:
                logger.warning("Invalid IoT data from MQTT",
                              device_id=device_id,
                              error=error_msg)
                return
            
            # Verify signature if present
            if iot_event.get("signature"):
                is_valid_sig, sig_error = signature_verifier.verify_iot_event(iot_event)
                if not is_valid_sig:
                    logger.warning("Invalid signature for MQTT data",
                                  device_id=device_id,
                                  error=sig_error)
                    return
            
            # Publish to Kafka
            success, event_id, kafka_error = kafka_producer.publish_event(iot_event)
            if success:
                logger.info("MQTT message processed and published to Kafka",
                           device_id=device_id,
                           event_id=event_id,
                           topic=topic)
            else:
                logger.error("Failed to publish MQTT message to Kafka",
                            device_id=device_id,
                            error=kafka_error)
            
        except Exception as e:
            logger.error("Error processing MQTT message",
                        topic=topic,
                        error=str(e))
    
    async def subscribe_to_sensors(self):
        """Subscribe to sensor topics and start processing messages."""
        if not self.client or not self.is_connected:
            raise RuntimeError("MQTT client not connected")
        
        try:
            # Subscribe to sensor topics
            await self.client.subscribe(settings.mqtt_topic_sensors)
            logger.info("Subscribed to MQTT topics", topic_pattern=settings.mqtt_topic_sensors)
            
            # Start processing messages
            self._running = True
            async with self.client.messages() as messages:
                async for message in messages:
                    if not self._running:
                        break
                    
                    await self._process_mqtt_message(message.topic.value, message.payload)
                    
        except Exception as e:
            logger.error("Error in MQTT subscription", error=str(e))
            raise
    
    async def start(self):
        """Start the MQTT client."""
        try:
            await self.connect()
            await self.subscribe_to_sensors()
        except Exception as e:
            logger.error("Failed to start MQTT client", error=str(e))
            await self.disconnect()
            raise
    
    async def stop(self):
        """Stop the MQTT client."""
        self._running = False
        await self.disconnect()
        logger.info("MQTT client stopped")
    
    def health_check(self) -> tuple[bool, str]:
        """
        Check MQTT client health.
        
        Returns:
            Tuple of (is_healthy, status_message)
        """
        if not self.is_connected:
            return False, "Not connected to MQTT broker"
        
        if not self._running:
            return False, "MQTT client not running"
        
        return True, f"Connected to {settings.mqtt_broker_host}:{settings.mqtt_broker_port}"


# Global MQTT client instance
mqtt_client = IoTMQTTClient()
