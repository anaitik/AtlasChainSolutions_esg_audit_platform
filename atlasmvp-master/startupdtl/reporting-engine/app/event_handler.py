"""
Event Handler for Reporting Engine

This module handles events from the hash-anchor service, specifically
proof_created events that trigger automatic report generation.
"""

import logging
from typing import Dict, Any, Optional
from datetime import datetime
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Company, ESGData, Report
from app.schemas import TemplateType, FileFormat
from app.report_generator import ReportGenerator
from app.data_processor import ESGDataProcessor

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class EventHandler:
    """Handles events from external services"""
    
    def __init__(self, db: Session):
        self.db = db
        self.report_generator = ReportGenerator(db)
        self.data_processor = ESGDataProcessor(db)
    
    def handle_proof_created_event(self, event_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Handle proof_created event from hash-anchor service
        
        Args:
            event_data: The proof_created event data
            
        Returns:
            Dict containing the processing result
        """
        event_id = event_data.get('event_id', 'unknown')
        record_id = event_data.get('record_id', 'unknown')
        company_id = event_data.get('company_id', 'unknown')
        
        logger.info(f"Processing proof_created event", extra={
            'event_id': event_id,
            'record_id': record_id,
            'company_id': company_id
        })
        
        try:
            # Step 1: Find or create company
            company = self._find_or_create_company(event_data)
            
            # Step 2: Create ESG data record
            esg_data = self._create_esg_data_record(event_data, company.id)
            
            # Step 3: Generate reports automatically
            reports = self._generate_automatic_reports(company.id, esg_data)
            
            result = {
                'event_id': event_id,
                'record_id': record_id,
                'company_id': company.id,
                'esg_data_id': esg_data.id,
                'reports_generated': len(reports),
                'reports': reports,
                'status': 'success',
                'timestamp': datetime.now().isoformat()
            }
            
            logger.info(f"Successfully processed proof_created event", extra={
                'event_id': event_id,
                'company_id': company.id,
                'reports_generated': len(reports)
            })
            
            return result
            
        except Exception as e:
            logger.error(f"Failed to process proof_created event", extra={
                'event_id': event_id,
                'error': str(e)
            })
            
            return {
                'event_id': event_id,
                'record_id': record_id,
                'company_id': company_id,
                'status': 'error',
                'error': str(e),
                'timestamp': datetime.now().isoformat()
            }
    
    def _find_or_create_company(self, event_data: Dict[str, Any]) -> Company:
        """Find existing company or create new one"""
        company_id = event_data.get('company_id', 'unknown')
        esg_data = event_data.get('esg_data', {})
        metadata = event_data.get('metadata', {})
        
        # Try to find existing company by ID or name
        company = self.db.query(Company).filter(Company.id == company_id).first()
        
        if not company:
            # Try to find by name from ESG data
            company_name = esg_data.get('company_name', f'Company_{company_id}')
            company = self.db.query(Company).filter(Company.name == company_name).first()
        
        if not company:
            # Create new company
            company = Company(
                name=esg_data.get('company_name', f'Company_{company_id}'),
                isin=esg_data.get('isin', f'ISIN_{company_id}'),
                sector=esg_data.get('industry', 'Unknown'),
                country=esg_data.get('country', 'Unknown')
            )
            self.db.add(company)
            self.db.commit()
            self.db.refresh(company)
            
            logger.info(f"Created new company", extra={
                'company_id': company.id,
                'company_name': company.name
            })
        
        return company
    
    def _create_esg_data_record(self, event_data: Dict[str, Any], company_id: int) -> ESGData:
        """Create ESG data record from event data"""
        esg_data = event_data.get('esg_data', {})
        metadata = event_data.get('metadata', {})
        report_date = event_data.get('report_date', datetime.now().strftime('%Y-%m-%d'))
        
        # Map ESG data fields
        esg_record = ESGData(
            company_id=company_id,
            reporting_period=report_date,
            
            # Environmental metrics
            carbon_footprint=esg_data.get('carbon_emissions'),
            renewable_energy_ratio=esg_data.get('renewable_energy_percentage'),
            
            # Social metrics
            diversity_ratio=esg_data.get('diversity_index'),
            customer_satisfaction=esg_data.get('employee_satisfaction_score'),
            
            # Governance metrics
            audit_quality_score=esg_data.get('governance_score'),
            
            # Metadata
            data_source=metadata.get('source', 'hash_anchor'),
            verification_status='verified'  # Since it came from hash-anchor
        )
        
        self.db.add(esg_record)
        self.db.commit()
        self.db.refresh(esg_record)
        
        logger.info(f"Created ESG data record", extra={
            'esg_data_id': esg_record.id,
            'company_id': company_id
        })
        
        return esg_record
    
    def _generate_automatic_reports(self, company_id: int, esg_data: ESGData) -> list:
        """Generate automatic reports for the company"""
        reports = []
        reporting_period = esg_data.reporting_period
        
        # Generate both CSRD and SFDR reports in PDF format
        template_types = [TemplateType.CSRD, TemplateType.SFDR]
        
        for template_type in template_types:
            try:
                result = self.report_generator.generate_report(
                    company_id=company_id,
                    template_type=template_type,
                    file_format=FileFormat.PDF,
                    reporting_period=reporting_period,
                    version="1.0"
                )
                
                reports.append({
                    'report_id': result['report_id'],
                    'template_type': template_type.value,
                    'file_format': FileFormat.PDF.value,
                    'file_path': result['file_path'],
                    'file_size': result['file_size'],
                    'version': result['version']
                })
                
                logger.info(f"Generated automatic report", extra={
                    'report_id': result['report_id'],
                    'template_type': template_type.value,
                    'company_id': company_id
                })
                
            except Exception as e:
                logger.error(f"Failed to generate report", extra={
                    'template_type': template_type.value,
                    'company_id': company_id,
                    'error': str(e)
                })
        
        return reports
    
    def get_event_processing_status(self, event_id: str) -> Optional[Dict[str, Any]]:
        """Get the processing status of an event"""
        # This could be enhanced to store event processing status in database
        # For now, we'll return a simple status
        return {
            'event_id': event_id,
            'status': 'processed',
            'timestamp': datetime.now().isoformat()
        }




