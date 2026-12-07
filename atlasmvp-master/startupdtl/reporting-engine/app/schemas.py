from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum


class TemplateType(str, Enum):
    CSRD = "CSRD"
    SFDR = "SFDR"


class FileFormat(str, Enum):
    PDF = "PDF"
    CSV = "CSV"


class ESGDataCreate(BaseModel):
    company_id: int
    reporting_period: str = Field(..., description="Reporting period (e.g., 2023-Q4)")
    
    # Environmental metrics
    carbon_footprint: Optional[float] = None
    energy_consumption: Optional[float] = None
    renewable_energy_ratio: Optional[float] = None
    water_consumption: Optional[float] = None
    waste_generated: Optional[float] = None
    recycling_rate: Optional[float] = None
    
    # Social metrics
    employee_count: Optional[int] = None
    diversity_ratio: Optional[float] = None
    safety_incidents: Optional[int] = None
    training_hours: Optional[float] = None
    community_investment: Optional[float] = None
    customer_satisfaction: Optional[float] = None
    
    # Governance metrics
    board_independence: Optional[float] = None
    executive_compensation_ratio: Optional[float] = None
    audit_quality_score: Optional[float] = None
    anti_corruption_policies: Optional[bool] = None
    whistleblower_protection: Optional[bool] = None
    
    data_source: Optional[str] = None
    verification_status: Optional[str] = None


class ESGDataResponse(ESGDataCreate):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None


class CompanyCreate(BaseModel):
    name: str
    isin: str
    sector: str
    country: str


class CompanyResponse(CompanyCreate):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None


class ReportRequest(BaseModel):
    company_id: int
    template_type: TemplateType
    file_format: FileFormat
    reporting_period: str
    version: Optional[str] = "1.0"


class ReportResponse(BaseModel):
    id: int
    company_id: int
    template_type: str
    version: str
    file_format: str
    file_path: str
    file_size: Optional[int] = None
    status: str
    generated_at: datetime


class ProcessedESGData(BaseModel):
    """Processed ESG data ready for report generation"""
    company_info: Dict[str, Any]
    environmental_metrics: Dict[str, Any]
    social_metrics: Dict[str, Any]
    governance_metrics: Dict[str, Any]
    summary_scores: Dict[str, float]
    trends: Dict[str, List[float]]
    compliance_status: Dict[str, bool]


class AuditCreate(BaseModel):
    report_id: int
    company_id: int
    supplier_id: str
    payment_amount: float
    currency: str = "EUR"
    auditor_name: Optional[str] = None
    audit_notes: Optional[str] = None


class AuditUpdate(BaseModel):
    audit_status: Optional[str] = None
    audit_score: Optional[float] = None
    auditor_name: Optional[str] = None
    audit_notes: Optional[str] = None


class AuditResponse(BaseModel):
    id: int
    report_id: int
    company_id: int
    supplier_id: str
    payment_amount: float
    currency: str
    audit_status: str
    audit_score: Optional[float] = None
    auditor_name: Optional[str] = None
    audit_notes: Optional[str] = None
    audit_started_at: Optional[datetime] = None
    audit_completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None


class WebhookPayload(BaseModel):
    audit_id: int
    company_id: int
    supplier_id: str
    payment_amount: float
    currency: str = "EUR"
    audit_status: str
    audit_score: Optional[float] = None
    timestamp: datetime