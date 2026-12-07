import os
import re
from typing import List, Dict, Optional, Tuple
from pathlib import Path
from datetime import datetime
from sqlalchemy.orm import Session
from app.models import Report
from app.schemas import TemplateType, FileFormat


class VersionManager:
    """Manage versioning for ESG reports"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def get_next_version(self, company_id: int, template_type: TemplateType) -> str:
        """Get the next version number for a company's report template"""
        # Get all reports for this company and template type
        reports = self.db.query(Report).filter(
            Report.company_id == company_id,
            Report.template_type == template_type.value
        ).order_by(Report.generated_at.desc()).all()
        
        if not reports:
            return "1.0"
        
        # Extract version numbers and find the highest
        versions = []
        for report in reports:
            try:
                # Parse version string (e.g., "1.0", "2.1", "1.2.3")
                version_parts = [int(x) for x in report.version.split('.')]
                versions.append(version_parts)
            except (ValueError, AttributeError):
                continue
        
        if not versions:
            return "1.0"
        
        # Find the highest version
        latest_version = max(versions)
        
        # Increment the minor version
        if len(latest_version) >= 2:
            latest_version[1] += 1
        else:
            latest_version.append(1)
        
        return '.'.join(map(str, latest_version))
    
    def get_version_history(self, company_id: int, template_type: Optional[TemplateType] = None) -> List[Dict]:
        """Get version history for a company's reports"""
        query = self.db.query(Report).filter(Report.company_id == company_id)
        
        if template_type:
            query = query.filter(Report.template_type == template_type.value)
        
        reports = query.order_by(Report.generated_at.desc()).all()
        
        history = []
        for report in reports:
            history.append({
                "version": report.version,
                "template_type": report.template_type,
                "file_format": report.file_format,
                "file_size": report.file_size,
                "status": report.status,
                "generated_at": report.generated_at,
                "file_path": report.file_path
            })
        
        return history
    
    def validate_version(self, version: str) -> bool:
        """Validate version string format"""
        # Version should be in format: major.minor[.patch]
        pattern = r'^\d+\.\d+(\.\d+)?$'
        return bool(re.match(pattern, version))
    
    def compare_versions(self, version1: str, version2: str) -> int:
        """Compare two version strings. Returns -1, 0, or 1"""
        def version_tuple(v):
            return tuple(map(int, v.split('.')))
        
        v1_tuple = version_tuple(version1)
        v2_tuple = version_tuple(version2)
        
        # Pad shorter version with zeros
        max_len = max(len(v1_tuple), len(v2_tuple))
        v1_tuple = v1_tuple + (0,) * (max_len - len(v1_tuple))
        v2_tuple = v2_tuple + (0,) * (max_len - len(v2_tuple))
        
        if v1_tuple < v2_tuple:
            return -1
        elif v1_tuple > v2_tuple:
            return 1
        else:
            return 0
    
    def get_latest_version(self, company_id: int, template_type: TemplateType) -> Optional[str]:
        """Get the latest version for a company's template"""
        report = self.db.query(Report).filter(
            Report.company_id == company_id,
            Report.template_type == template_type.value
        ).order_by(Report.generated_at.desc()).first()
        
        return report.version if report else None
    
    def create_version_branch(self, company_id: int, template_type: TemplateType, 
                            base_version: str, branch_name: str) -> str:
        """Create a version branch (e.g., 1.0 -> 1.1-beta)"""
        if not self.validate_version(base_version):
            raise ValueError(f"Invalid base version: {base_version}")
        
        # Create branch version
        branch_version = f"{base_version}-{branch_name}"
        
        return branch_version
    
    def merge_version_branch(self, company_id: int, template_type: TemplateType,
                           branch_version: str) -> str:
        """Merge a version branch back to main version"""
        # Extract base version from branch
        base_version = branch_version.split('-')[0]
        
        # Get next main version
        next_version = self.get_next_version(company_id, template_type)
        
        return next_version
    
    def archive_version(self, report_id: int) -> bool:
        """Archive a specific report version"""
        report = self.db.query(Report).filter(Report.id == report_id).first()
        if not report:
            return False
        
        report.status = "archived"
        self.db.commit()
        return True
    
    def restore_version(self, report_id: int) -> bool:
        """Restore an archived report version"""
        report = self.db.query(Report).filter(Report.id == report_id).first()
        if not report:
            return False
        
        report.status = "generated"
        self.db.commit()
        return True
    
    def get_version_statistics(self, company_id: int) -> Dict:
        """Get version statistics for a company"""
        reports = self.db.query(Report).filter(Report.company_id == company_id).all()
        
        stats = {
            "total_reports": len(reports),
            "by_template": {},
            "by_format": {},
            "by_status": {},
            "version_distribution": {}
        }
        
        for report in reports:
            # By template
            template = report.template_type
            stats["by_template"][template] = stats["by_template"].get(template, 0) + 1
            
            # By format
            format_type = report.file_format
            stats["by_format"][format_type] = stats["by_format"].get(format_type, 0) + 1
            
            # By status
            status = report.status
            stats["by_status"][status] = stats["by_status"].get(status, 0) + 1
            
            # Version distribution
            version = report.version
            stats["version_distribution"][version] = stats["version_distribution"].get(version, 0) + 1
        
        return stats
    
    def cleanup_old_versions(self, company_id: int, keep_versions: int = 5) -> int:
        """Keep only the latest N versions for a company"""
        # Get all reports for the company, grouped by template type
        reports_by_template = {}
        
        all_reports = self.db.query(Report).filter(
            Report.company_id == company_id
        ).order_by(Report.generated_at.desc()).all()
        
        for report in all_reports:
            template = report.template_type
            if template not in reports_by_template:
                reports_by_template[template] = []
            reports_by_template[template].append(report)
        
        archived_count = 0
        
        for template, reports in reports_by_template.items():
            if len(reports) > keep_versions:
                # Archive older versions
                for report in reports[keep_versions:]:
                    if report.status == "generated":
                        report.status = "archived"
                        archived_count += 1
        
        self.db.commit()
        return archived_count
