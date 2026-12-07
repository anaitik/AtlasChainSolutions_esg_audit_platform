#!/bin/bash

echo "Starting Atlas Integration Services..."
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

# Start Schema Mapper
start_service "Schema Mapper" "cd schema-mapper && npm start" "3001"

# Start Data Validator API
start_service "Data Validator API" "cd data-validator && python start_api_server.py" "5000"

# Start Atlas ERP Connector
start_service "Atlas ERP Connector" "cd atlas-erp-connector && npm start" "3000"

echo
echo "All services are starting up..."
echo
echo "Service URLs:"
echo "- Atlas ERP Connector: http://localhost:3000"
echo "- Schema Mapper: http://localhost:3001"
echo "- Data Validator API: http://localhost:5000"
echo
echo "To test the integration, run:"
echo "  cd atlas-erp-connector"
echo "  node test-integration.js"
echo
echo "Press Ctrl+C to stop all services"

# Wait for user interrupt
trap 'echo "Stopping services..."; kill $(jobs -p); exit' INT
wait




