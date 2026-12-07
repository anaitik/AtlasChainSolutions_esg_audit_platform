import os
from typing import Optional
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql://username:password@localhost:5432/esg_reporting"
    secret_key: str = "your-secret-key-here"
    environment: str = "development"
    log_level: str = "INFO"
    report_output_dir: str = "./reports"
    max_file_size_mb: int = 50
    
    # Webhook Configuration
    payment_automator_url: str = "http://localhost:7000"
    webhook_secret: str = "your-webhook-secret-here"
    webhook_timeout: int = 30
    
    class Config:
        env_file = ".env"


settings = Settings()
