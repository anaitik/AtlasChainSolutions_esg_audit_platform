#!/bin/bash

# ESG Platform API Gateway Startup Script

echo "🚀 Starting ESG Platform API Gateway..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

# Check if .env file exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Creating from env.example..."
    cp env.example .env
    echo "📝 Please edit .env file with your configuration before starting the service."
    exit 1
fi

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Check if all required services are running (optional)
echo "🔍 Checking service dependencies..."

# Function to check if a service is running
check_service() {
    local service_name=$1
    local service_url=$2
    
    if curl -s --connect-timeout 5 "$service_url/health" > /dev/null 2>&1; then
        echo "✅ $service_name is running"
        return 0
    else
        echo "⚠️  $service_name is not running (optional)"
        return 1
    fi
}

# Check services (these are optional for basic functionality)
check_service "Schema Mapper" "http://localhost:3000"
check_service "Data Validator" "http://localhost:5000"
check_service "Hash Anchor" "http://localhost:8080"
check_service "Reporting Engine" "http://localhost:8000"

echo ""
echo "🎯 Starting API Gateway..."

# Start the service
if [ "$1" = "dev" ]; then
    echo "🔧 Starting in development mode..."
    npm run dev
else
    echo "🏭 Starting in production mode..."
    npm start
fi
