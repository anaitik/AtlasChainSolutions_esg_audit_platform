from fastapi import FastAPI, Depends, HTTPException, status, BackgroundTasks
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List, Optional
import os
from datetime import datetime

from app.database import get_db
from app.models import Company, ESGData, Report, Audit
from app.schemas import (
    CompanyCreate, CompanyResponse, ESGDataCreate, ESGDataResponse,
    ReportRequest, ReportResponse, TemplateType, FileFormat,
    AuditCreate, AuditUpdate, AuditResponse, WebhookPayload
)
from app.report_generator import ReportGenerator
from app.versioning import VersionManager
from app.data_processor import ESGDataProcessor
from app.event_handler import EventHandler
from app.webhook_service import webhook_service

app = FastAPI(
    title="ESG Reporting Engine",
    description="Microservice for generating ESG/CSRD formatted reports from database data",
    version="1.0.0"
)

# Dependency injection
def get_report_generator(db: Session = Depends(get_db)) -> ReportGenerator:
    return ReportGenerator(db)

def get_version_manager(db: Session = Depends(get_db)) -> VersionManager:
    return VersionManager(db)

def get_data_processor(db: Session = Depends(get_db)) -> ESGDataProcessor:
    return ESGDataProcessor(db)

def get_event_handler(db: Session = Depends(get_db)) -> EventHandler:
    return EventHandler(db)


@app.get("/")
async def root():
    """Root endpoint with API information"""
    return {
        "message": "ESG Reporting Engine API",
        "version": "1.0.0",
        "endpoints": {
            "companies": "/companies",
            "esg-data": "/esg-data",
            "reports": "/reports",
            "versioning": "/versioning",
            "events": "/events",
            "audits": "/audits"
        }
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "timestamp": datetime.now()}


# Company Management Endpoints
@app.post("/companies", response_model=CompanyResponse)
async def create_company(company: CompanyCreate, db: Session = Depends(get_db)):
    """Create a new company"""
    # Check if company with ISIN already exists
    existing_company = db.query(Company).filter(Company.isin == company.isin).first()
    if existing_company:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Company with this ISIN already exists"
        )
    
    db_company = Company(**company.dict())
    db.add(db_company)
    db.commit()
    db.refresh(db_company)
    
    return db_company


@app.get("/companies", response_model=List[CompanyResponse])
async def get_companies(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    """Get list of companies"""
    companies = db.query(Company).offset(skip).limit(limit).all()
    return companies


@app.get("/companies/{company_id}", response_model=CompanyResponse)
async def get_company(company_id: int, db: Session = Depends(get_db)):
    """Get a specific company by ID"""
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found"
        )
    return company


# ESG Data Management Endpoints
@app.post("/esg-data", response_model=ESGDataResponse)
async def create_esg_data(esg_data: ESGDataCreate, db: Session = Depends(get_db)):
    """Create new ESG data entry"""
    # Verify company exists
    company = db.query(Company).filter(Company.id == esg_data.company_id).first()
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found"
        )
    
    db_esg_data = ESGData(**esg_data.dict())
    db.add(db_esg_data)
    db.commit()
    db.refresh(db_esg_data)
    
    return db_esg_data


@app.get("/esg-data", response_model=List[ESGDataResponse])
async def get_esg_data(
    company_id: Optional[int] = None,
    reporting_period: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """Get ESG data with optional filtering"""
    query = db.query(ESGData)
    
    if company_id:
        query = query.filter(ESGData.company_id == company_id)
    if reporting_period:
        query = query.filter(ESGData.reporting_period == reporting_period)
    
    esg_data = query.offset(skip).limit(limit).all()
    return esg_data


@app.get("/esg-data/{esg_data_id}", response_model=ESGDataResponse)
async def get_esg_data_by_id(esg_data_id: int, db: Session = Depends(get_db)):
    """Get specific ESG data entry by ID"""
    esg_data = db.query(ESGData).filter(ESGData.id == esg_data_id).first()
    if not esg_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="ESG data not found"
        )
    return esg_data


# Report Generation Endpoints
@app.post("/reports/generate", response_model=ReportResponse)
async def generate_report(
    report_request: ReportRequest,
    background_tasks: BackgroundTasks,
    report_generator: ReportGenerator = Depends(get_report_generator),
    version_manager: VersionManager = Depends(get_version_manager)
):
    """Generate ESG report in specified format"""
    
    # Verify company exists
    company = report_generator.db.query(Company).filter(
        Company.id == report_request.company_id
    ).first()
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found"
        )
    
    # Get or generate version
    if not report_request.version:
        version = version_manager.get_next_version(
            report_request.company_id, 
            report_request.template_type
        )
    else:
        if not version_manager.validate_version(report_request.version):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid version format. Use format: major.minor[.patch]"
            )
        version = report_request.version
    
    try:
        # Generate report
        result = report_generator.generate_report(
            company_id=report_request.company_id,
            template_type=report_request.template_type,
            file_format=report_request.file_format,
            reporting_period=report_request.reporting_period,
            version=version
        )
        
        return ReportResponse(
            id=result["report_id"],
            company_id=report_request.company_id,
            template_type=result["template_type"],
            version=result["version"],
            file_format=result["file_format"],
            file_path=result["file_path"],
            file_size=result["file_size"],
            status="generated",
            generated_at=result["generated_at"]
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Report generation failed: {str(e)}"
        )


@app.get("/reports", response_model=List[ReportResponse])
async def get_reports(
    company_id: Optional[int] = None,
    template_type: Optional[TemplateType] = None,
    file_format: Optional[FileFormat] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """Get list of generated reports with optional filtering"""
    query = db.query(Report)
    
    if company_id:
        query = query.filter(Report.company_id == company_id)
    if template_type:
        query = query.filter(Report.template_type == template_type.value)
    if file_format:
        query = query.filter(Report.file_format == file_format.value)
    
    reports = query.offset(skip).limit(limit).all()
    return reports


@app.get("/reports/{report_id}", response_model=ReportResponse)
async def get_report(report_id: int, db: Session = Depends(get_db)):
    """Get specific report by ID"""
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found"
        )
    return report


@app.get("/reports/{report_id}/download")
async def download_report(report_id: int, db: Session = Depends(get_db)):
    """Download report file"""
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found"
        )
    
    if not os.path.exists(report.file_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report file not found"
        )
    
    return FileResponse(
        path=report.file_path,
        filename=os.path.basename(report.file_path),
        media_type='application/octet-stream'
    )


@app.delete("/reports/{report_id}")
async def delete_report(report_id: int, db: Session = Depends(get_db)):
    """Delete a report and its file"""
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found"
        )
    
    # Delete file if it exists
    if os.path.exists(report.file_path):
        try:
            os.remove(report.file_path)
        except OSError:
            pass  # File might already be deleted
    
    # Delete database record
    db.delete(report)
    db.commit()
    
    return {"message": "Report deleted successfully"}


# Versioning Endpoints
@app.get("/versioning/{company_id}/history")
async def get_version_history(
    company_id: int,
    template_type: Optional[TemplateType] = None,
    version_manager: VersionManager = Depends(get_version_manager)
):
    """Get version history for a company's reports"""
    history = version_manager.get_version_history(company_id, template_type)
    return {"company_id": company_id, "version_history": history}


@app.get("/versioning/{company_id}/latest")
async def get_latest_version(
    company_id: int,
    template_type: TemplateType,
    version_manager: VersionManager = Depends(get_version_manager)
):
    """Get latest version for a company's template"""
    latest_version = version_manager.get_latest_version(company_id, template_type)
    return {
        "company_id": company_id,
        "template_type": template_type.value,
        "latest_version": latest_version
    }


@app.get("/versioning/{company_id}/next")
async def get_next_version(
    company_id: int,
    template_type: TemplateType,
    version_manager: VersionManager = Depends(get_version_manager)
):
    """Get next version number for a company's template"""
    next_version = version_manager.get_next_version(company_id, template_type)
    return {
        "company_id": company_id,
        "template_type": template_type.value,
        "next_version": next_version
    }


@app.get("/versioning/{company_id}/statistics")
async def get_version_statistics(
    company_id: int,
    version_manager: VersionManager = Depends(get_version_manager)
):
    """Get version statistics for a company"""
    stats = version_manager.get_version_statistics(company_id)
    return {"company_id": company_id, "statistics": stats}


@app.post("/versioning/{company_id}/cleanup")
async def cleanup_old_versions(
    company_id: int,
    keep_versions: int = 5,
    version_manager: VersionManager = Depends(get_version_manager)
):
    """Clean up old versions, keeping only the latest N versions"""
    archived_count = version_manager.cleanup_old_versions(company_id, keep_versions)
    return {
        "company_id": company_id,
        "archived_versions": archived_count,
        "kept_versions": keep_versions
    }


# Data Analysis Endpoints
@app.get("/analysis/{company_id}/processed")
async def get_processed_esg_data(
    company_id: int,
    reporting_period: str,
    template_type: TemplateType,
    data_processor: ESGDataProcessor = Depends(get_data_processor)
):
    """Get processed ESG data for analysis"""
    try:
        processed_data = data_processor.process_esg_data(
            company_id, reporting_period, template_type
        )
        return processed_data
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )


@app.get("/analysis/{company_id}/trends")
async def get_esg_trends(
    company_id: int,
    periods: int = 4,
    data_processor: ESGDataProcessor = Depends(get_data_processor)
):
    """Get ESG trends for a company"""
    historical_df = data_processor.get_historical_data(company_id, periods)
    if historical_df.empty:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No historical data found for this company"
        )
    
    trends = data_processor.analyze_trends(historical_df)
    return {
        "company_id": company_id,
        "periods_analyzed": len(historical_df),
        "trends": trends
    }


# Event Handling Endpoints
@app.post("/events/proof_created")
async def handle_proof_created_event(
    event_data: dict,
    event_handler: EventHandler = Depends(get_event_handler)
):
    """Handle proof_created event from hash-anchor service"""
    try:
        result = event_handler.handle_proof_created_event(event_data)
        
        if result['status'] == 'success':
            return result
        else:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Event processing failed: {result.get('error', 'Unknown error')}"
            )
            
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Event processing failed: {str(e)}"
        )


@app.get("/events/{event_id}/status")
async def get_event_status(
    event_id: str,
    event_handler: EventHandler = Depends(get_event_handler)
):
    """Get the processing status of an event"""
    try:
        status = event_handler.get_event_processing_status(event_id)
        if status:
            return status
        else:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found"
            )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get event status: {str(e)}"
        )


@app.post("/events/test")
async def test_event_processing(
    test_data: dict,
    event_handler: EventHandler = Depends(get_event_handler)
):
    """Test endpoint for event processing"""
    try:
        # Create a test event
        test_event = {
            'event_type': 'proof_created',
            'event_id': f'test_{datetime.now().timestamp()}',
            'timestamp': datetime.now().isoformat(),
            'record_id': test_data.get('record_id', 'test_record'),
            'company_id': test_data.get('company_id', 'test_company'),
            'hash': test_data.get('hash', 'test_hash'),
            'hedera_tx_id': test_data.get('hedera_tx_id', 'test_tx_id'),
            'block_hash': test_data.get('block_hash', 'test_block_hash'),
            'report_date': test_data.get('report_date', datetime.now().strftime('%Y-%m-%d')),
            'esg_data': test_data.get('esg_data', {
                'company_name': 'Test Company',
                'carbon_emissions': 100.0,
                'renewable_energy_percentage': 50.0,
                'diversity_index': 0.7,
                'employee_satisfaction_score': 4.0,
                'governance_score': 85
            }),
            'metadata': test_data.get('metadata', {
                'source': 'test',
                'validation_score': 90
            }),
            'anchor_status': 'success'
        }
        
        result = event_handler.handle_proof_created_event(test_event)
        return result
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Test event processing failed: {str(e)}"
        )


# Audit Management Endpoints
@app.post("/audits", response_model=AuditResponse)
async def create_audit(
    audit_data: AuditCreate,
    db: Session = Depends(get_db)
):
    """Create a new audit record"""
    try:
        # Verify report exists
        report = db.query(Report).filter(Report.id == audit_data.report_id).first()
        if not report:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Report not found"
            )
        
        # Verify company exists
        company = db.query(Company).filter(Company.id == audit_data.company_id).first()
        if not company:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Company not found"
            )
        
        # Create audit record
        audit = Audit(**audit_data.dict())
        db.add(audit)
        db.commit()
        db.refresh(audit)
        
        return audit
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create audit: {str(e)}"
        )


@app.get("/audits", response_model=List[AuditResponse])
async def get_audits(
    company_id: Optional[int] = None,
    audit_status: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """Get list of audits with optional filtering"""
    query = db.query(Audit)
    
    if company_id:
        query = query.filter(Audit.company_id == company_id)
    if audit_status:
        query = query.filter(Audit.audit_status == audit_status)
    
    audits = query.offset(skip).limit(limit).all()
    return audits


@app.get("/audits/{audit_id}", response_model=AuditResponse)
async def get_audit(
    audit_id: int,
    db: Session = Depends(get_db)
):
    """Get specific audit by ID"""
    audit = db.query(Audit).filter(Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Audit not found"
        )
    return audit


@app.patch("/audits/{audit_id}", response_model=AuditResponse)
async def update_audit(
    audit_id: int,
    audit_update: AuditUpdate,
    db: Session = Depends(get_db)
):
    """Update audit status and details"""
    audit = db.query(Audit).filter(Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Audit not found"
        )
    
    try:
        # Update audit fields
        update_data = audit_update.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(audit, field, value)
        
        # Set timestamps based on status
        if audit_update.audit_status == "in_progress" and not audit.audit_started_at:
            audit.audit_started_at = datetime.now()
        elif audit_update.audit_status in ["passed", "failed"] and not audit.audit_completed_at:
            audit.audit_completed_at = datetime.now()
        
        db.commit()
        db.refresh(audit)
        
        # Send webhook if audit passed
        if audit_update.audit_status == "passed":
            try:
                webhook_result = webhook_service.notify_audit_passed(audit)
                logger.info(f"Webhook notification sent for audit {audit_id}", extra=webhook_result)
            except Exception as e:
                logger.error(f"Failed to send webhook for audit {audit_id}: {str(e)}")
        
        return audit
        
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update audit: {str(e)}"
        )


@app.post("/audits/{audit_id}/mark_passed")
async def mark_audit_passed(
    audit_id: int,
    audit_score: Optional[float] = None,
    auditor_name: Optional[str] = None,
    audit_notes: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Mark audit as passed and trigger payment webhook"""
    audit = db.query(Audit).filter(Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Audit not found"
        )
    
    try:
        # Update audit status
        audit.audit_status = "passed"
        audit.audit_score = audit_score
        audit.auditor_name = auditor_name
        audit.audit_notes = audit_notes
        audit.audit_completed_at = datetime.now()
        
        db.commit()
        db.refresh(audit)
        
        # Send webhook notification
        webhook_result = webhook_service.notify_audit_passed(audit)
        
        return {
            "audit_id": audit_id,
            "status": "passed",
            "webhook_notification": webhook_result,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to mark audit as passed: {str(e)}"
        )


@app.get("/webhooks/status")
async def get_webhook_status():
    """Get webhook service status"""
    try:
        connectivity = webhook_service.test_connectivity()
        return {
            "webhook_service": "active",
            "connectivity": connectivity,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        return {
            "webhook_service": "error",
            "error": str(e),
            "timestamp": datetime.now().isoformat()
        }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
