#!/bin/bash

echo "Starting Complete Integration with Webhooks..."
echo "================================================"

# Function to start service in background
start_service() {
    local service_name=$1
    local command=$2
    local port=$3
    
    echo "Starting $service_name on port $port..."
    $command &
    local pid=$!
    echo "$service_name started with PID: $pid"
    echo $pid > "${service_name,,}.pid"
}

# Start Payment Automator Service
start_service "Payment Automator" "cd payment-automator && python app.py" 7000

# Start Reporting Engine Service
start_service "Reporting Engine" "cd reporting-engine && python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload" 8000

# Start Hash Anchor Service
start_service "Hash Anchor" "cd hash-anchor && go run main.go" 8080

# Start Data Validator Service
start_service "Data Validator" "cd data-validator && python api_server.py" 5000

# Start Schema Mapper Service
start_service "Schema Mapper" "cd schema-mapper && node src/app.js" 3001

# Start API Gateway Service
start_service "API Gateway" "cd api-gateway && node src/app.js" 3000

# Start Atlas Dashboard
start_service "Atlas Dashboard" "cd atlas-dashboard && npm start" 3000

# Start Unified API Gateway
start_service "Unified API Gateway" "cd api-gateway && node src/app.js" 4000

echo ""
echo "================================================"
echo "All services are starting..."
echo ""
echo "Service URLs:"
echo "- Unified API Gateway: http://localhost:4000"
echo "- Payment Automator: http://localhost:7000"
echo "- Reporting Engine: http://localhost:8000"
echo "- Hash Anchor: http://localhost:8080"
echo "- Data Validator: http://localhost:5000"
echo "- Schema Mapper: http://localhost:3001"
echo "- Atlas ERP Connector: http://localhost:3000"
echo "- Atlas Dashboard: http://localhost:3000"
echo ""
echo "Test the webhook integration:"
echo "python test_webhook_integration.py"
echo ""
echo "To stop all services, run:"
echo "./stop-all-services.sh"
echo ""
echo "Press Ctrl+C to exit this script (services will continue running)"
echo ""

# Wait for user input
read -p "Press Enter to continue..."

# Function to stop all services
stop_all_services() {
    echo "Stopping all services..."
    for pidfile in *.pid; do
        if [ -f "$pidfile" ]; then
            pid=$(cat "$pidfile")
            service_name=$(basename "$pidfile" .pid)
            echo "Stopping $service_name (PID: $pid)..."
            kill $pid 2>/dev/null || echo "Service $service_name already stopped"
            rm "$pidfile"
        fi
    done
    echo "All services stopped."
}

# Set up signal handlers
trap stop_all_services SIGINT SIGTERM

# Keep script running
while true; do
    sleep 1
done
