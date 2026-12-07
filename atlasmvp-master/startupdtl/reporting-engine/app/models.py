from sqlalchemy import Column, Integer, String, Float, DateTime, Text, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Company(Base):
    __tablename__ = "companies"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    isin = Column(String(12), unique=True, nullable=False, index=True)
    sector = Column(String(100), nullable=False)
    country = Column(String(100), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    esg_data = relationship("ESGData", back_populates="company")
    reports = relationship("Report", back_populates="company")


class ESGData(Base):
    __tablename__ = "esg_data"
    
    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    
    # Environmental metrics
    carbon_footprint = Column(Float)
    energy_consumption = Column(Float)
    renewable_energy_ratio = Column(Float)
    water_consumption = Column(Float)
    waste_generated = Column(Float)
    recycling_rate = Column(Float)
    
    # Social metrics
    employee_count = Column(Integer)
    diversity_ratio = Column(Float)
    safety_incidents = Column(Integer)
    training_hours = Column(Float)
    community_investment = Column(Float)
    customer_satisfaction = Column(Float)
    
    # Governance metrics
    board_independence = Column(Float)
    executive_compensation_ratio = Column(Float)
    audit_quality_score = Column(Float)
    anti_corruption_policies = Column(Boolean)
    whistleblower_protection = Column(Boolean)
    
    # Metadata
    reporting_period = Column(String(20), nullable=False)  # e.g., "2023-Q4"
    data_source = Column(String(100))
    verification_status = Column(String(50))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    company = relationship("Company", back_populates="esg_data")


class Report(Base):
    __tablename__ = "reports"
    
    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    template_type = Column(String(20), nullable=False)  # "CSRD" or "SFDR"
    version = Column(String(20), nullable=False)  # e.g., "1.0", "2.1"
    file_format = Column(String(10), nullable=False)  # "PDF" or "CSV"
    file_path = Column(String(500), nullable=False)
    file_size = Column(Integer)
    status = Column(String(20), default="generated")  # "generated", "failed", "archived"
    generated_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    company = relationship("Company", back_populates="reports")


class Audit(Base):
    __tablename__ = "audits"
    
    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("reports.id"), nullable=False)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    supplier_id = Column(String(255), nullable=False)
    payment_amount = Column(Float, nullable=False)
    currency = Column(String(3), default="EUR")
    audit_status = Column(String(20), default="pending")  # "pending", "in_progress", "passed", "failed"
    audit_score = Column(Float)  # 0-100 score
    auditor_name = Column(String(255))
    audit_notes = Column(Text)
    audit_started_at = Column(DateTime(timezone=True))
    audit_completed_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    report = relationship("Report")
    company = relationship("Company")