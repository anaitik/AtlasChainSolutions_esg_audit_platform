@echo off
echo Starting Atlas Integration Services...
echo.

echo Starting Schema Mapper (Port 3001)...
start "Schema Mapper" cmd /k "cd schema-mapper && npm start"

timeout /t 3 /nobreak > nul

echo Starting Data Validator API (Port 5000)...
start "Data Validator API" cmd /k "cd data-validator && python start_api_server.py"

timeout /t 3 /nobreak > nul

echo Starting Atlas ERP Connector (Port 3000)...
start "Atlas ERP Connector" cmd /k "cd atlas-erp-connector && npm start"

timeout /t 5 /nobreak > nul

echo.
echo All services are starting up...
echo.
echo Service URLs:
echo - Atlas ERP Connector: http://localhost:3000
echo - Schema Mapper: http://localhost:3001
echo - Data Validator API: http://localhost:5000
echo.
echo To test the integration, run:
echo   cd atlas-erp-connector
echo   node test-integration.js
echo.
pause




