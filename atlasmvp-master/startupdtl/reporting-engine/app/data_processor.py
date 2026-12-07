import pandas as pd
import numpy as np
from typing import Dict, List, Any, Optional
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.models import Company, ESGData
from app.schemas import ProcessedESGData, TemplateType


class ESGDataProcessor:
    """Process ESG data using Pandas for analysis and report generation"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def get_company_esg_data(self, company_id: int, reporting_period: str) -> pd.DataFrame:
        """Retrieve ESG data for a company and convert to DataFrame"""
        esg_records = self.db.query(ESGData).filter(
            ESGData.company_id == company_id,
            ESGData.reporting_period == reporting_period
        ).all()
        
        if not esg_records:
            raise ValueError(f"No ESG data found for company {company_id} in period {reporting_period}")
        
        # Convert to DataFrame
        data = []
        for record in esg_records:
            data.append({
                'id': record.id,
                'company_id': record.company_id,
                'reporting_period': record.reporting_period,
                'carbon_footprint': record.carbon_footprint,
                'energy_consumption': record.energy_consumption,
                'renewable_energy_ratio': record.renewable_energy_ratio,
                'water_consumption': record.water_consumption,
                'waste_generated': record.waste_generated,
                'recycling_rate': record.recycling_rate,
                'employee_count': record.employee_count,
                'diversity_ratio': record.diversity_ratio,
                'safety_incidents': record.safety_incidents,
                'training_hours': record.training_hours,
                'community_investment': record.community_investment,
                'customer_satisfaction': record.customer_satisfaction,
                'board_independence': record.board_independence,
                'executive_compensation_ratio': record.executive_compensation_ratio,
                'audit_quality_score': record.audit_quality_score,
                'anti_corruption_policies': record.anti_corruption_policies,
                'whistleblower_protection': record.whistleblower_protection,
                'data_source': record.data_source,
                'verification_status': record.verification_status,
                'created_at': record.created_at
            })
        
        return pd.DataFrame(data)
    
    def get_historical_data(self, company_id: int, periods: int = 4) -> pd.DataFrame:
        """Get historical ESG data for trend analysis"""
        # Get recent periods
        esg_records = self.db.query(ESGData).filter(
            ESGData.company_id == company_id
        ).order_by(ESGData.reporting_period.desc()).limit(periods).all()
        
        if not esg_records:
            return pd.DataFrame()
        
        data = []
        for record in esg_records:
            data.append({
                'reporting_period': record.reporting_period,
                'carbon_footprint': record.carbon_footprint,
                'renewable_energy_ratio': record.renewable_energy_ratio,
                'diversity_ratio': record.diversity_ratio,
                'safety_incidents': record.safety_incidents,
                'board_independence': record.board_independence,
                'audit_quality_score': record.audit_quality_score
            })
        
        return pd.DataFrame(data)
    
    def calculate_esg_scores(self, df: pd.DataFrame) -> Dict[str, float]:
        """Calculate ESG scores from the data"""
        scores = {}
        
        # Environmental Score (0-100)
        env_metrics = ['carbon_footprint', 'renewable_energy_ratio', 'recycling_rate']
        env_values = []
        for metric in env_metrics:
            if metric in df.columns and not df[metric].isna().all():
                if metric == 'carbon_footprint':
                    # Lower is better for carbon footprint
                    val = 100 - (df[metric].mean() / 1000 * 10)  # Normalize
                else:
                    # Higher is better for renewable energy and recycling
                    val = df[metric].mean()
                env_values.append(max(0, min(100, val)))
        
        scores['environmental'] = np.mean(env_values) if env_values else 0
        
        # Social Score (0-100)
        social_metrics = ['diversity_ratio', 'customer_satisfaction', 'training_hours']
        social_values = []
        for metric in social_metrics:
            if metric in df.columns and not df[metric].isna().all():
                val = df[metric].mean()
                if metric == 'training_hours':
                    val = min(100, val / 10)  # Normalize training hours
                social_values.append(max(0, min(100, val)))
        
        scores['social'] = np.mean(social_values) if social_values else 0
        
        # Governance Score (0-100)
        gov_metrics = ['board_independence', 'audit_quality_score']
        gov_values = []
        for metric in gov_metrics:
            if metric in df.columns and not df[metric].isna().all():
                val = df[metric].mean()
                gov_values.append(max(0, min(100, val)))
        
        # Add boolean metrics
        bool_metrics = ['anti_corruption_policies', 'whistleblower_protection']
        bool_count = 0
        for metric in bool_metrics:
            if metric in df.columns and not df[metric].isna().all():
                if df[metric].any():
                    bool_count += 1
        
        if bool_metrics:
            bool_score = (bool_count / len(bool_metrics)) * 100
            gov_values.append(bool_score)
        
        scores['governance'] = np.mean(gov_values) if gov_values else 0
        
        # Overall ESG Score
        scores['overall'] = np.mean([scores['environmental'], scores['social'], scores['governance']])
        
        return scores
    
    def analyze_trends(self, historical_df: pd.DataFrame) -> Dict[str, List[float]]:
        """Analyze trends in ESG metrics over time"""
        trends = {}
        
        if historical_df.empty:
            return trends
        
        # Sort by reporting period
        historical_df = historical_df.sort_values('reporting_period')
        
        trend_metrics = [
            'carbon_footprint', 'renewable_energy_ratio', 'diversity_ratio',
            'safety_incidents', 'board_independence', 'audit_quality_score'
        ]
        
        for metric in trend_metrics:
            if metric in historical_df.columns:
                values = historical_df[metric].dropna().tolist()
                if len(values) > 1:
                    trends[metric] = values
        
        return trends
    
    def check_compliance(self, df: pd.DataFrame, template_type: TemplateType) -> Dict[str, bool]:
        """Check compliance with regulatory requirements"""
        compliance = {}
        
        if template_type == TemplateType.CSRD:
            # CSRD compliance checks
            compliance['carbon_disclosure'] = not df['carbon_footprint'].isna().all()
            compliance['diversity_reporting'] = not df['diversity_ratio'].isna().all()
            compliance['governance_structure'] = not df['board_independence'].isna().all()
            compliance['audit_quality'] = not df['audit_quality_score'].isna().all()
            
        elif template_type == TemplateType.SFDR:
            # SFDR compliance checks
            compliance['sustainability_risks'] = not df['carbon_footprint'].isna().all()
            compliance['principal_adverse_impacts'] = not df['renewable_energy_ratio'].isna().all()
            compliance['remuneration_policy'] = not df['executive_compensation_ratio'].isna().all()
            compliance['transparency'] = not df['audit_quality_score'].isna().all()
        
        return compliance
    
    def process_esg_data(self, company_id: int, reporting_period: str, template_type: TemplateType) -> ProcessedESGData:
        """Main method to process ESG data for report generation"""
        # Get company information
        company = self.db.query(Company).filter(Company.id == company_id).first()
        if not company:
            raise ValueError(f"Company with ID {company_id} not found")
        
        company_info = {
            'id': company.id,
            'name': company.name,
            'isin': company.isin,
            'sector': company.sector,
            'country': company.country
        }
        
        # Get current ESG data
        esg_df = self.get_company_esg_data(company_id, reporting_period)
        
        # Get historical data for trends
        historical_df = self.get_historical_data(company_id)
        
        # Calculate scores
        scores = self.calculate_esg_scores(esg_df)
        
        # Analyze trends
        trends = self.analyze_trends(historical_df)
        
        # Check compliance
        compliance = self.check_compliance(esg_df, template_type)
        
        # Organize metrics by category
        environmental_metrics = {
            'carbon_footprint': esg_df['carbon_footprint'].iloc[0] if not esg_df.empty else None,
            'energy_consumption': esg_df['energy_consumption'].iloc[0] if not esg_df.empty else None,
            'renewable_energy_ratio': esg_df['renewable_energy_ratio'].iloc[0] if not esg_df.empty else None,
            'water_consumption': esg_df['water_consumption'].iloc[0] if not esg_df.empty else None,
            'waste_generated': esg_df['waste_generated'].iloc[0] if not esg_df.empty else None,
            'recycling_rate': esg_df['recycling_rate'].iloc[0] if not esg_df.empty else None
        }
        
        social_metrics = {
            'employee_count': esg_df['employee_count'].iloc[0] if not esg_df.empty else None,
            'diversity_ratio': esg_df['diversity_ratio'].iloc[0] if not esg_df.empty else None,
            'safety_incidents': esg_df['safety_incidents'].iloc[0] if not esg_df.empty else None,
            'training_hours': esg_df['training_hours'].iloc[0] if not esg_df.empty else None,
            'community_investment': esg_df['community_investment'].iloc[0] if not esg_df.empty else None,
            'customer_satisfaction': esg_df['customer_satisfaction'].iloc[0] if not esg_df.empty else None
        }
        
        governance_metrics = {
            'board_independence': esg_df['board_independence'].iloc[0] if not esg_df.empty else None,
            'executive_compensation_ratio': esg_df['executive_compensation_ratio'].iloc[0] if not esg_df.empty else None,
            'audit_quality_score': esg_df['audit_quality_score'].iloc[0] if not esg_df.empty else None,
            'anti_corruption_policies': esg_df['anti_corruption_policies'].iloc[0] if not esg_df.empty else None,
            'whistleblower_protection': esg_df['whistleblower_protection'].iloc[0] if not esg_df.empty else None
        }
        
        return ProcessedESGData(
            company_info=company_info,
            environmental_metrics=environmental_metrics,
            social_metrics=social_metrics,
            governance_metrics=governance_metrics,
            summary_scores=scores,
            trends=trends,
            compliance_status=compliance
        )
