#!/usr/bin/env python3
"""
Database initialization script for ESG Reporting Engine
"""

import os
import sys
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Add the project root to the Python path
sys.path.append(os.path.dirname(os.path.dirname(__file__)))

from app.database import Base
from app.models import Company, ESGData, Report
from config import settings

def init_database():
    """Initialize the database with tables and sample data"""
    
    # Create engine
    engine = create_engine(settings.database_url)
    
    # Create all tables
    Base.metadata.create_all(bind=engine)
    
    # Create session
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    db = SessionLocal()
    
    try:
        # Check if data already exists
        if db.query(Company).first():
            print("Database already contains data. Skipping initialization.")
            return
        
        # Create sample companies
        companies = [
            Company(
                name="TechCorp Solutions",
                isin="US1234567890",
                sector="Technology",
                country="United States"
            ),
            Company(
                name="GreenEnergy Ltd",
                isin="GB9876543210",
                sector="Energy",
                country="United Kingdom"
            ),
            Company(
                name="Sustainable Manufacturing Inc",
                isin="DE1122334455",
                sector="Manufacturing",
                country="Germany"
            )
        ]
        
        for company in companies:
            db.add(company)
        
        db.commit()
        
        # Create sample ESG data
        esg_data_entries = [
            ESGData(
                company_id=1,
                reporting_period="2023-Q4",
                carbon_footprint=1250.5,
                energy_consumption=5000.0,
                renewable_energy_ratio=45.2,
                water_consumption=1200.0,
                waste_generated=150.0,
                recycling_rate=75.0,
                employee_count=500,
                diversity_ratio=52.1,
                safety_incidents=2,
                training_hours=25.5,
                community_investment=50000.0,
                customer_satisfaction=88.5,
                board_independence=75.0,
                executive_compensation_ratio=12.5,
                audit_quality_score=85.0,
                anti_corruption_policies=True,
                whistleblower_protection=True,
                data_source="Internal Systems",
                verification_status="Verified"
            ),
            ESGData(
                company_id=2,
                reporting_period="2023-Q4",
                carbon_footprint=800.2,
                energy_consumption=3000.0,
                renewable_energy_ratio=85.0,
                water_consumption=800.0,
                waste_generated=75.0,
                recycling_rate=90.0,
                employee_count=300,
                diversity_ratio=48.5,
                safety_incidents=1,
                training_hours=30.0,
                community_investment=75000.0,
                customer_satisfaction=92.0,
                board_independence=80.0,
                executive_compensation_ratio=8.5,
                audit_quality_score=90.0,
                anti_corruption_policies=True,
                whistleblower_protection=True,
                data_source="Internal Systems",
                verification_status="Verified"
            ),
            ESGData(
                company_id=3,
                reporting_period="2023-Q4",
                carbon_footprint=2100.0,
                energy_consumption=8000.0,
                renewable_energy_ratio=25.0,
                water_consumption=2000.0,
                waste_generated=300.0,
                recycling_rate=60.0,
                employee_count=800,
                diversity_ratio=45.0,
                safety_incidents=5,
                training_hours=20.0,
                community_investment=30000.0,
                customer_satisfaction=75.0,
                board_independence=65.0,
                executive_compensation_ratio=15.0,
                audit_quality_score=75.0,
                anti_corruption_policies=True,
                whistleblower_protection=False,
                data_source="Internal Systems",
                verification_status="Pending"
            )
        ]
        
        for esg_data in esg_data_entries:
            db.add(esg_data)
        
        db.commit()
        
        print("Database initialized successfully!")
        print(f"Created {len(companies)} companies and {len(esg_data_entries)} ESG data entries.")
        
    except Exception as e:
        print(f"Error initializing database: {e}")
        db.rollback()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    init_database()
