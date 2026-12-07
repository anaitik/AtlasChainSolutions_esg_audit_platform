"""Kafka producer for publishing IoT events."""

import json
import uuid
from datetime import datetime, timezone
from typing import Dict, Any, Optional
from kafka import KafkaProducer
from kafka.errors import KafkaError
import structlog
from config import settings

logger = structlog.get_logger()


class IoTKafkaProducer:
    """Kafka producer for IoT events."""
    
    def __init__(self):
        self.producer = None
        self.topic = settings.kafka_topic_iot_events
        self._initialize_producer()
    
    def _initialize_producer(self):
        """Initialize Kafka producer."""
        try:
            self.producer = KafkaProducer(
                bootstrap_servers=settings.kafka_bootstrap_servers.split(','),
                value_serializer=lambda v: json.dumps(v).encode('utf-8'),
                key_serializer=lambda k: k.encode('utf-8') if k else None,
                security_protocol=settings.kafka_security_protocol,
                retries=3,
                retry_backoff_ms=1000,
                request_timeout_ms=30000,
                api_version=(0, 10, 1)
            )
            logger.info("Kafka producer initialized successfully", 
                       bootstrap_servers=settings.kafka_bootstrap_servers,
                       topic=self.topic)
        except Exception as e:
            logger.error("Failed to initialize Kafka producer", error=str(e))
            self.producer = None
    
    def _enrich_event(self, event_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Enrich IoT event with additional metadata.
        
        Args:
            event_data: Original IoT event data
            
        Returns:
            Enriched event data
        """
        enriched_event = event_data.copy()
        
        # Add processing metadata
        enriched_event['processing_metadata'] = {
            'event_id': str(uuid.uuid4()),
            'processed_at': datetime.now(timezone.utc).isoformat(),
            'gateway_version': '1.0.0',
            'source': 'atlas-iot-gateway'
        }
        
        # Ensure timestamp is present
        if 'timestamp' not in enriched_event:
            enriched_event['timestamp'] = datetime.now(timezone.utc).isoformat()
        
        return enriched_event
    
    def publish_event(self, event_data: Dict[str, Any]) -> tuple[bool, Optional[str], Optional[str]]:
        """
        Publish IoT event to Kafka topic.
        
        Args:
            event_data: IoT event data to publish
            
        Returns:
            Tuple of (success, event_id, error_message)
        """
        if not self.producer:
            error_msg = "Kafka producer not initialized"
            logger.error(error_msg)
            return False, None, error_msg
        
        try:
            # Enrich event with metadata
            enriched_event = self._enrich_event(event_data)
            event_id = enriched_event['processing_metadata']['event_id']
            
            # Use device_id as partition key for consistent ordering
            device_id = event_data.get('device_id', 'unknown')
            
            # Publish to Kafka
            future = self.producer.send(
                self.topic,
                value=enriched_event,
                key=device_id
            )
            
            # Wait for confirmation
            record_metadata = future.get(timeout=10)
            
            logger.info("IoT event published successfully",
                       event_id=event_id,
                       device_id=device_id,
                       topic=record_metadata.topic,
                       partition=record_metadata.partition,
                       offset=record_metadata.offset)
            
            return True, event_id, None
            
        except KafkaError as e:
            error_msg = f"Kafka error: {str(e)}"
            logger.error("Failed to publish IoT event", 
                        device_id=event_data.get('device_id'),
                        error=error_msg)
            return False, None, error_msg
        except Exception as e:
            error_msg = f"Unexpected error: {str(e)}"
            logger.error("Unexpected error publishing IoT event",
                        device_id=event_data.get('device_id'),
                        error=error_msg)
            return False, None, error_msg
    
    def publish_batch(self, events: list[Dict[str, Any]]) -> tuple[int, int, list[str]]:
        """
        Publish multiple IoT events in batch.
        
        Args:
            events: List of IoT event data to publish
            
        Returns:
            Tuple of (successful_count, failed_count, error_messages)
        """
        successful_count = 0
        failed_count = 0
        error_messages = []
        
        for event in events:
            success, _, error_msg = self.publish_event(event)
            if success:
                successful_count += 1
            else:
                failed_count += 1
                error_messages.append(f"Event {event.get('device_id', 'unknown')}: {error_msg}")
        
        logger.info("Batch publish completed",
                   successful_count=successful_count,
                   failed_count=failed_count)
        
        return successful_count, failed_count, error_messages
    
    def close(self):
        """Close Kafka producer."""
        if self.producer:
            self.producer.flush()
            self.producer.close()
            logger.info("Kafka producer closed")
    
    def health_check(self) -> tuple[bool, str]:
        """
        Check Kafka producer health.
        
        Returns:
            Tuple of (is_healthy, status_message)
        """
        if not self.producer:
            return False, "Producer not initialized"
        
        try:
            # Try to get metadata for the topic
            metadata = self.producer.partitions_for(self.topic)
            if metadata is None:
                return False, f"Topic {self.topic} not found"
            
            return True, f"Producer healthy, topic {self.topic} has {len(metadata)} partitions"
        except Exception as e:
            return False, f"Health check failed: {str(e)}"


# Global Kafka producer instance
kafka_producer = IoTKafkaProducer()
