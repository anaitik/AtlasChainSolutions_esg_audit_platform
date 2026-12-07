#!/usr/bin/env python3
"""Startup script for Atlas IoT Gateway."""

import os
import sys
import subprocess
from pathlib import Path


def check_dependencies():
    """Check if required dependencies are installed."""
    try:
        import fastapi
        import uvicorn
        import kafka
        import paho.mqtt
        import cryptography
        import jsonschema
        import structlog
        print("✓ All dependencies are installed")
        return True
    except ImportError as e:
        print(f"✗ Missing dependency: {e}")
        print("Please run: pip install -r requirements.txt")
        return False


def check_keys():
    """Check if RSA keys exist."""
    keys_dir = Path("keys")
    public_key = keys_dir / "public_key.pem"
    private_key = keys_dir / "private_key.pem"
    
    if not public_key.exists() or not private_key.exists():
        print("✗ RSA keys not found")
        print("Generating keys...")
        try:
            subprocess.run([sys.executable, "scripts/generate_keys.py"], check=True)
            print("✓ Keys generated successfully")
        except subprocess.CalledProcessError:
            print("✗ Failed to generate keys")
            return False
    else:
        print("✓ RSA keys found")
    
    return True


def main():
    """Main startup function."""
    print("Atlas IoT Gateway Startup")
    print("=" * 30)
    
    # Check dependencies
    if not check_dependencies():
        sys.exit(1)
    
    # Check keys
    if not check_keys():
        sys.exit(1)
    
    # Start the service
    print("\nStarting Atlas IoT Gateway...")
    print("API will be available at: http://localhost:8000")
    print("Health check: http://localhost:8000/health")
    print("API docs: http://localhost:8000/docs")
    print("\nPress Ctrl+C to stop the service")
    
    try:
        from main import app
        import uvicorn
        from config import settings
        
        uvicorn.run(
            app,
            host=settings.api_host,
            port=settings.api_port,
            log_level=settings.log_level.lower()
        )
    except KeyboardInterrupt:
        print("\nShutting down...")
    except Exception as e:
        print(f"Error starting service: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()

