@echo off
echo Starting Complete Integration with Webhooks...
echo ================================================

echo.
echo Starting Payment Automator Service...
start "Payment Automator" cmd /k "cd payment-automator && python app.py"

echo.
echo Starting Reporting Engine Service...
start "Reporting Engine" cmd /k "cd reporting-engine && python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

echo.
echo Starting Hash Anchor Service...
start "Hash Anchor" cmd /k "cd hash-anchor && go run main.go"

echo.
echo Starting Data Validator Service...
start "Data Validator" cmd /k "cd data-validator && python api_server.py"

echo.
echo Starting Schema Mapper Service...
start "Schema Mapper" cmd /k "cd schema-mapper && node src/app.js"

echo.
echo Starting API Gateway Service...
start "API Gateway" cmd /k "cd api-gateway && node src/app.js"

echo.
echo Starting Atlas Dashboard...
start "Atlas Dashboard" cmd /k "cd atlas-dashboard && npm start"

echo.
echo Starting Unified API Gateway...
start "Unified API Gateway" cmd /k "cd api-gateway && node src/app.js"

echo.
echo ================================================
echo All services are starting...
echo.
echo Service URLs:
echo - Unified API Gateway: http://localhost:4000
echo - Payment Automator: http://localhost:7000
echo - Reporting Engine: http://localhost:8000
echo - Hash Anchor: http://localhost:8080
echo - Data Validator: http://localhost:5000
echo - Schema Mapper: http://localhost:3001
echo - Atlas ERP Connector: http://localhost:3000
echo - Atlas Dashboard: http://localhost:3000
echo.
echo Test the webhook integration:
echo python test_webhook_integration.py
echo.
echo Press any key to exit...
pause > nul
