"""FastAPI application for Atlas IoT Gateway."""

import asyncio
import structlog
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, BackgroundTasks, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import List, Dict, Any
import uvicorn

from config import settings
from models import IoTEvent, IoTEventResponse, HealthCheck
from validators import iot_validator
from signature_verifier import signature_verifier
from kafka_producer import kafka_producer
from mqtt_client import mqtt_client

# Configure structured logging
structlog.configure(
    processors=[
        structlog.stdlib.filter_by_level,
        structlog.stdlib.add_logger_name,
        structlog.stdlib.add_log_level,
        structlog.stdlib.PositionalArgumentsFormatter(),
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.StackInfoRenderer(),
        structlog.processors.format_exc_info,
        structlog.processors.UnicodeDecoder(),
        structlog.processors.JSONRenderer()
    ],
    context_class=dict,
    logger_factory=structlog.stdlib.LoggerFactory(),
    wrapper_class=structlog.stdlib.BoundLogger,
    cache_logger_on_first_use=True,
)

logger = structlog.get_logger()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager."""
    # Startup
    logger.info("Starting Atlas IoT Gateway")
    
    # Start MQTT client in background
    try:
        mqtt_task = asyncio.create_task(mqtt_client.start())
        # Keep reference to prevent garbage collection
        app.state.mqtt_task = mqtt_task
        logger.info("MQTT client started")
    except Exception as e:
        logger.error("Failed to start MQTT client", error=str(e))
    
    yield
    
    # Shutdown
    logger.info("Shutting down Atlas IoT Gateway")
    await mqtt_client.stop()
    kafka_producer.close()


# Create FastAPI app
app = FastAPI(
    title="Atlas IoT Gateway",
    description="IoT data ingestion service with validation, signature verification, and Kafka publishing",
    version="1.0.0",
    lifespan=lifespan
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", response_model=Dict[str, str])
async def root():
    """Root endpoint."""
    return {
        "service": "Atlas IoT Gateway",
        "version": "1.0.0",
        "status": "running"
    }


@app.get("/health", response_model=HealthCheck)
async def health_check():
    """Health check endpoint."""
    services = {}
    
    # Check Kafka producer
    kafka_healthy, kafka_msg = kafka_producer.health_check()
    services["kafka"] = "healthy" if kafka_healthy else f"unhealthy: {kafka_msg}"
    
    # Check MQTT client
    mqtt_healthy, mqtt_msg = mqtt_client.health_check()
    services["mqtt"] = "healthy" if mqtt_healthy else f"unhealthy: {mqtt_msg}"
    
    overall_status = "healthy" if kafka_healthy and mqtt_healthy else "degraded"
    
    return HealthCheck(
        status=overall_status,
        services=services
    )


@app.post("/api/v1/events", response_model=IoTEventResponse)
async def ingest_iot_event(
    event: IoTEvent,
    background_tasks: BackgroundTasks
) -> IoTEventResponse:
    """
    Ingest a single IoT event.
    
    Args:
        event: IoT event data
        background_tasks: FastAPI background tasks
        
    Returns:
        Processing result
    """
    try:
        # Convert Pydantic model to dict
        event_data = event.dict()
        
        # Validate JSON schema
        is_valid, error_msg = iot_validator.validate_iot_data(event_data)
        if not is_valid:
            raise HTTPException(status_code=400, detail=f"Validation error: {error_msg}")
        
        # Verify digital signature
        is_valid_sig, sig_error = signature_verifier.verify_iot_event(event_data)
        if not is_valid_sig:
            raise HTTPException(status_code=401, detail=f"Signature verification failed: {sig_error}")
        
        # Publish to Kafka
        success, event_id, kafka_error = kafka_producer.publish_event(event_data)
        if not success:
            raise HTTPException(status_code=500, detail=f"Failed to publish to Kafka: {kafka_error}")
        
        logger.info("IoT event processed successfully",
                   device_id=event.device_id,
                   event_type=event.event_type,
                   event_id=event_id)
        
        return IoTEventResponse(
            success=True,
            message="Event processed successfully",
            event_id=event_id
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Unexpected error processing IoT event",
                    device_id=event.device_id,
                    error=str(e))
        raise HTTPException(status_code=500, detail="Internal server error")


@app.post("/api/v1/events/batch", response_model=Dict[str, Any])
async def ingest_iot_events_batch(
    events: List[IoTEvent],
    background_tasks: BackgroundTasks
) -> Dict[str, Any]:
    """
    Ingest multiple IoT events in batch.
    
    Args:
        events: List of IoT events
        background_tasks: FastAPI background tasks
        
    Returns:
        Batch processing results
    """
    if len(events) > 1000:
        raise HTTPException(status_code=400, detail="Batch size cannot exceed 1000 events")
    
    successful_events = []
    failed_events = []
    
    for i, event in enumerate(events):
        try:
            # Convert to dict
            event_data = event.dict()
            
            # Validate
            is_valid, error_msg = iot_validator.validate_iot_data(event_data)
            if not is_valid:
                failed_events.append({
                    "index": i,
                    "device_id": event.device_id,
                    "error": f"Validation error: {error_msg}"
                })
                continue
            
            # Verify signature
            is_valid_sig, sig_error = signature_verifier.verify_iot_event(event_data)
            if not is_valid_sig:
                failed_events.append({
                    "index": i,
                    "device_id": event.device_id,
                    "error": f"Signature verification failed: {sig_error}"
                })
                continue
            
            successful_events.append(event_data)
            
        except Exception as e:
            failed_events.append({
                "index": i,
                "device_id": event.device_id,
                "error": f"Processing error: {str(e)}"
            })
    
    # Publish successful events to Kafka
    if successful_events:
        _, _, errors = kafka_producer.publish_batch(successful_events)
        
        # Add Kafka failures to failed events
        for error in errors:
            failed_events.append({
                "index": -1,  # Kafka-level failure
                "device_id": "unknown",
                "error": error
            })
    
    logger.info("Batch processing completed",
               total_events=len(events),
               successful=len(successful_events),
               failed=len(failed_events))
    
    return {
        "total_events": len(events),
        "successful_count": len(successful_events),
        "failed_count": len(failed_events),
        "failed_events": failed_events
    }


@app.post("/api/v1/events/raw", response_model=IoTEventResponse)
async def ingest_raw_iot_data(
    raw_data: Dict[str, Any],
    background_tasks: BackgroundTasks
) -> IoTEventResponse:
    """
    Ingest raw IoT data (JSON validation only).
    
    Args:
        raw_data: Raw IoT data dictionary
        background_tasks: FastAPI background tasks
        
    Returns:
        Processing result
    """
    try:
        # Validate JSON schema
        is_valid, error_msg = iot_validator.validate_iot_data(raw_data)
        if not is_valid:
            raise HTTPException(status_code=400, detail=f"Validation error: {error_msg}")
        
        # Verify signature if present
        if raw_data.get("signature"):
            is_valid_sig, sig_error = signature_verifier.verify_iot_event(raw_data)
            if not is_valid_sig:
                raise HTTPException(status_code=401, detail=f"Signature verification failed: {sig_error}")
        
        # Publish to Kafka
        success, event_id, kafka_error = kafka_producer.publish_event(raw_data)
        if not success:
            raise HTTPException(status_code=500, detail=f"Failed to publish to Kafka: {kafka_error}")
        
        logger.info("Raw IoT data processed successfully",
                   device_id=raw_data.get("device_id"),
                   event_id=event_id)
        
        return IoTEventResponse(
            success=True,
            message="Raw data processed successfully",
            event_id=event_id
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Unexpected error processing raw IoT data",
                    device_id=raw_data.get("device_id"),
                    error=str(e))
        raise HTTPException(status_code=500, detail="Internal server error")


@app.get("/api/v1/metrics")
async def get_metrics() -> Dict[str, Any]:
    """Get service metrics."""
    return {
        "service": "atlas-iot-gateway",
        "version": "1.0.0",
        "uptime": "N/A",  # Could be implemented with startup time tracking
        "kafka_topic": settings.kafka_topic_iot_events,
        "mqtt_topic_pattern": settings.mqtt_topic_sensors,
        "signature_verification_enabled": settings.verify_signatures
    }


if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host=settings.api_host,
        port=settings.api_port,
        log_level=settings.log_level.lower(),
        reload=True
    )
