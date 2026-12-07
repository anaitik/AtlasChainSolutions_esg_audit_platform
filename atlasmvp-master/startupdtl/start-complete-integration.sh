#!/bin/bash

echo "Starting Complete ESG Integration Services..."
echo

# Function to start service in background
start_service() {
    local service_name=$1
    local command=$2
    local port=$3
    
    echo "Starting $service_name (Port $port)..."
    $command &
    local pid=$!
    echo "$service_name started with PID $pid"
    sleep 3
}

echo "Starting PostgreSQL (if not running)..."
echo "Please ensure PostgreSQL is running on localhost:5432"
echo

# Start Hash Anchor Service
start_service "Hash Anchor Service" "cd hash-anchor && go run main.go" "8080"

# Start Reporting Engine
start_service "Reporting Engine" "cd reporting-engine && python -m uvicorn app.main:app --host 0.0.0.0 --port 8000" "8000"

# Start Data Validator API with Hash Anchor Integration
start_service "Data Validator API" "cd data-validator && python start_api_server.py" "5000"

# Start Schema Mapper
start_service "Schema Mapper" "cd schema-mapper && npm start" "3001"

# Start Atlas ERP Connector
start_service "Atlas ERP Connector" "cd atlas-erp-connector && npm start" "3000"

echo
echo "All services are starting up..."
echo
echo "Service URLs:"
echo "- Atlas ERP Connector: http://localhost:3000"
echo "- Schema Mapper: http://localhost:3001"
echo "- Data Validator API: http://localhost:5000"
echo "- Reporting Engine: http://localhost:8000"
echo "- Hash Anchor Service: http://localhost:8080"
echo
echo "To test the complete integration pipeline, run:"
echo "  cd atlas-erp-connector"
echo "  node test-integration.js"
echo
echo "To test the hash anchor integration, run:"
echo "  cd data-validator"
echo "  python test_hash_anchor_integration.py"
echo
echo "To test the hash anchor to reporting engine integration, run:"
echo "  python test_hash_anchor_reporting_integration.py"
echo
echo "Press Ctrl+C to stop all services"

# Wait for user interrupt
trap 'echo "Stopping services..."; kill $(jobs -p); exit' INT
wait




