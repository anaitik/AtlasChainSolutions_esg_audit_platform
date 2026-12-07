import os
import pandas as pd
from datetime import datetime
from typing import Dict, Any, Optional
from pathlib import Path
from jinja2 import Environment, FileSystemLoader
from weasyprint import HTML, CSS
from reportlab.lib.pagesizes import letter, A4
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.units import inch
from sqlalchemy.orm import Session
from app.models import Report, Company
from app.schemas import ProcessedESGData, TemplateType, FileFormat
from app.data_processor import ESGDataProcessor
from config import settings


class ReportGenerator:
    """Generate ESG reports in PDF and CSV formats"""
    
    def __init__(self, db: Session):
        self.db = db
        self.output_dir = Path(settings.report_output_dir)
        self.output_dir.mkdir(exist_ok=True)
        
        # Setup Jinja2 environment for HTML templates
        template_dir = Path(__file__).parent / "templates"
        self.jinja_env = Environment(loader=FileSystemLoader(template_dir))
    
    def generate_versioned_filename(self, company_name: str, template_type: str, 
                                  file_format: str, version: str) -> str:
        """Generate versioned filename for reports"""
        # Clean company name for filename
        clean_name = "".join(c for c in company_name if c.isalnum() or c in (' ', '-', '_')).rstrip()
        clean_name = clean_name.replace(' ', '_')
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"{clean_name}_{template_type}_{version}_{timestamp}.{file_format.lower()}"
        
        return filename
    
    def generate_pdf_report(self, processed_data: ProcessedESGData, template_type: TemplateType,
                          version: str, reporting_period: str) -> str:
        """Generate PDF report using HTML template and WeasyPrint"""
        
        # Select template based on type
        if template_type == TemplateType.CSRD:
            template = self.jinja_env.get_template("csrd_template.html")
        else:
            template = self.jinja_env.get_template("sfdr_template.html")
        
        # Render HTML
        html_content = template.render(
            company_info=processed_data.company_info,
            environmental_metrics=processed_data.environmental_metrics,
            social_metrics=processed_data.social_metrics,
            governance_metrics=processed_data.governance_metrics,
            summary_scores=processed_data.summary_scores,
            trends=processed_data.trends,
            compliance_status=processed_data.compliance_status,
            reporting_period=reporting_period,
            generation_date=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            version=version
        )
        
        # Generate filename
        filename = self.generate_versioned_filename(
            processed_data.company_info['name'], 
            template_type.value, 
            FileFormat.PDF.value, 
            version
        )
        
        file_path = self.output_dir / filename
        
        # Convert HTML to PDF
        HTML(string=html_content).write_pdf(str(file_path))
        
        return str(file_path)
    
    def generate_csv_report(self, processed_data: ProcessedESGData, template_type: TemplateType,
                          version: str, reporting_period: str) -> str:
        """Generate CSV report with structured ESG data"""
        
        # Generate filename
        filename = self.generate_versioned_filename(
            processed_data.company_info['name'], 
            template_type.value, 
            FileFormat.CSV.value, 
            version
        )
        
        file_path = self.output_dir / filename
        
        # Create structured data for CSV
        csv_data = []
        
        # Company information
        csv_data.append({
            'Category': 'Company Information',
            'Metric': 'Company Name',
            'Value': processed_data.company_info['name'],
            'Unit': '',
            'Reporting Period': reporting_period
        })
        csv_data.append({
            'Category': 'Company Information',
            'Metric': 'ISIN',
            'Value': processed_data.company_info['isin'],
            'Unit': '',
            'Reporting Period': reporting_period
        })
        csv_data.append({
            'Category': 'Company Information',
            'Metric': 'Sector',
            'Value': processed_data.company_info['sector'],
            'Unit': '',
            'Reporting Period': reporting_period
        })
        csv_data.append({
            'Category': 'Company Information',
            'Metric': 'Country',
            'Value': processed_data.company_info['country'],
            'Unit': '',
            'Reporting Period': reporting_period
        })
        
        # ESG Scores
        csv_data.append({
            'Category': 'ESG Scores',
            'Metric': 'Overall ESG Score',
            'Value': processed_data.summary_scores['overall'],
            'Unit': '/100',
            'Reporting Period': reporting_period
        })
        csv_data.append({
            'Category': 'ESG Scores',
            'Metric': 'Environmental Score',
            'Value': processed_data.summary_scores['environmental'],
            'Unit': '/100',
            'Reporting Period': reporting_period
        })
        csv_data.append({
            'Category': 'ESG Scores',
            'Metric': 'Social Score',
            'Value': processed_data.summary_scores['social'],
            'Unit': '/100',
            'Reporting Period': reporting_period
        })
        csv_data.append({
            'Category': 'ESG Scores',
            'Metric': 'Governance Score',
            'Value': processed_data.summary_scores['governance'],
            'Unit': '/100',
            'Reporting Period': reporting_period
        })
        
        # Environmental metrics
        for metric, value in processed_data.environmental_metrics.items():
            if value is not None:
                unit = self._get_metric_unit(metric, 'environmental')
                csv_data.append({
                    'Category': 'Environmental',
                    'Metric': metric.replace('_', ' ').title(),
                    'Value': value,
                    'Unit': unit,
                    'Reporting Period': reporting_period
                })
        
        # Social metrics
        for metric, value in processed_data.social_metrics.items():
            if value is not None:
                unit = self._get_metric_unit(metric, 'social')
                csv_data.append({
                    'Category': 'Social',
                    'Metric': metric.replace('_', ' ').title(),
                    'Value': value,
                    'Unit': unit,
                    'Reporting Period': reporting_period
                })
        
        # Governance metrics
        for metric, value in processed_data.governance_metrics.items():
            if value is not None:
                unit = self._get_metric_unit(metric, 'governance')
                csv_data.append({
                    'Category': 'Governance',
                    'Metric': metric.replace('_', ' ').title(),
                    'Value': value,
                    'Unit': unit,
                    'Reporting Period': reporting_period
                })
        
        # Compliance status
        for requirement, status in processed_data.compliance_status.items():
            csv_data.append({
                'Category': 'Compliance',
                'Metric': requirement.replace('_', ' ').title(),
                'Value': 'Compliant' if status else 'Non-Compliant',
                'Unit': '',
                'Reporting Period': reporting_period
            })
        
        # Convert to DataFrame and save
        df = pd.DataFrame(csv_data)
        df.to_csv(file_path, index=False)
        
        return str(file_path)
    
    def _get_metric_unit(self, metric: str, category: str) -> str:
        """Get appropriate unit for metric"""
        units = {
            'environmental': {
                'carbon_footprint': 'tCO2e',
                'energy_consumption': 'MWh',
                'renewable_energy_ratio': '%',
                'water_consumption': 'm³',
                'waste_generated': 'tonnes',
                'recycling_rate': '%'
            },
            'social': {
                'employee_count': 'count',
                'diversity_ratio': '%',
                'safety_incidents': 'count',
                'training_hours': 'hours',
                'community_investment': '€',
                'customer_satisfaction': '%'
            },
            'governance': {
                'board_independence': '%',
                'executive_compensation_ratio': 'ratio',
                'audit_quality_score': '/100',
                'anti_corruption_policies': 'boolean',
                'whistleblower_protection': 'boolean'
            }
        }
        
        return units.get(category, {}).get(metric, '')
    
    def generate_report(self, company_id: int, template_type: TemplateType, 
                       file_format: FileFormat, reporting_period: str, 
                       version: str = "1.0") -> Dict[str, Any]:
        """Main method to generate ESG report"""
        
        # Process ESG data
        processor = ESGDataProcessor(self.db)
        processed_data = processor.process_esg_data(company_id, reporting_period, template_type)
        
        # Generate report based on format
        if file_format == FileFormat.PDF:
            file_path = self.generate_pdf_report(processed_data, template_type, version, reporting_period)
        else:
            file_path = self.generate_csv_report(processed_data, template_type, version, reporting_period)
        
        # Get file size
        file_size = os.path.getsize(file_path)
        
        # Save report record to database
        report = Report(
            company_id=company_id,
            template_type=template_type.value,
            version=version,
            file_format=file_format.value,
            file_path=file_path,
            file_size=file_size,
            status="generated"
        )
        
        self.db.add(report)
        self.db.commit()
        self.db.refresh(report)
        
        return {
            "report_id": report.id,
            "file_path": file_path,
            "file_size": file_size,
            "template_type": template_type.value,
            "version": version,
            "file_format": file_format.value,
            "generated_at": report.generated_at
        }
    
    def get_report_history(self, company_id: int, limit: int = 10) -> list:
        """Get report generation history for a company"""
        reports = self.db.query(Report).filter(
            Report.company_id == company_id
        ).order_by(Report.generated_at.desc()).limit(limit).all()
        
        return [
            {
                "id": report.id,
                "template_type": report.template_type,
                "version": report.version,
                "file_format": report.file_format,
                "file_size": report.file_size,
                "status": report.status,
                "generated_at": report.generated_at
            }
            for report in reports
        ]
    
    def cleanup_old_reports(self, days_old: int = 30) -> int:
        """Clean up old report files and database records"""
        from datetime import timedelta
        
        cutoff_date = datetime.now() - timedelta(days=days_old)
        
        # Get old reports
        old_reports = self.db.query(Report).filter(
            Report.generated_at < cutoff_date,
            Report.status == "generated"
        ).all()
        
        deleted_count = 0
        for report in old_reports:
            # Delete file if it exists
            if os.path.exists(report.file_path):
                try:
                    os.remove(report.file_path)
                    deleted_count += 1
                except OSError:
                    pass  # File might already be deleted
            
            # Update database record
            report.status = "archived"
        
        self.db.commit()
        return deleted_count
