#!/usr/bin/env python3
"""
Startup script for the ESG Data Validator API Server
"""

import os
import sys
from pathlib import Path

# Add the current directory to Python path
current_dir = Path(__file__).parent
sys.path.insert(0, str(current_dir))

# Set environment variables
os.environ.setdefault('PORT', '5000')
os.environ.setdefault('HOST', '0.0.0.0')
os.environ.setdefault('DEBUG', 'false')

# Import and run the API server
from api_server import app

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    host = os.environ.get('HOST', '0.0.0.0')
    debug = os.environ.get('DEBUG', 'false').lower() == 'true'
    
    print(f"Starting ESG Data Validator API server...")
    print(f"Host: {host}")
    print(f"Port: {port}")
    print(f"Debug: {debug}")
    print(f"Health check: http://{host}:{port}/health")
    print(f"Validate endpoint: http://{host}:{port}/validate")
    
    app.run(host=host, port=port, debug=debug)

