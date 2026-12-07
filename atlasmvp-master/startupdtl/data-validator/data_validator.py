#!/usr/bin/env python3
"""
ESG Data Validator Service

A service that scores incoming ESG records (0-100) based on:
- Completeness: Required fields present
- Consistency: Data format and value validation
- Source reputation: Trustworthiness of data source

Output format: {"record_id": "...", "score": 87, "status": "verified"}
"""

import yaml
import json
import logging
from typing import Dict, Any, List, Optional
from dataclasses import dataclass
from pathlib import Path
import re
from datetime import datetime

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@dataclass
class ValidationResult:
    """Result of data validation"""
    record_id: str
    score: int
    status: str
    details: Dict[str, Any]


class ESGDataValidator:
    """ESG Data Validator that scores records based on ruleset configuration"""
    
    def __init__(self, ruleset_path: str):
        """
        Initialize validator with ruleset from YAML file
        
        Args:
            ruleset_path: Path to YAML ruleset configuration
        """
        self.ruleset = self._load_ruleset(ruleset_path)
        self.weights = self.ruleset.get('weights', {
            'completeness': 0.4,
            'consistency': 0.4,
            'source_reputation': 0.2
        })
        
    def _load_ruleset(self, ruleset_path: str) -> Dict[str, Any]:
        """Load validation ruleset from YAML file"""
        try:
            with open(ruleset_path, 'r', encoding='utf-8') as file:
                return yaml.safe_load(file)
        except FileNotFoundError:
            logger.error(f"Ruleset file not found: {ruleset_path}")
            raise
        except yaml.YAMLError as e:
            logger.error(f"Error parsing YAML ruleset: {e}")
            raise
    
    def validate_record(self, record: Dict[str, Any]) -> ValidationResult:
        """
        Validate a single ESG record and return scoring result
        
        Args:
            record: ESG record to validate
            
        Returns:
            ValidationResult with score and status
        """
        record_id = record.get('record_id', 'unknown')
        
        # Calculate scores for each dimension
        completeness_score = self._calculate_completeness_score(record)
        consistency_score = self._calculate_consistency_score(record)
        source_reputation_score = self._calculate_source_reputation_score(record)
        
        # Calculate weighted total score
        total_score = int(
            completeness_score * self.weights['completeness'] +
            consistency_score * self.weights['consistency'] +
            source_reputation_score * self.weights['source_reputation']
        )
        
        # Determine status based on score
        status = self._determine_status(total_score)
        
        # Create detailed results
        details = {
            'completeness_score': completeness_score,
            'consistency_score': consistency_score,
            'source_reputation_score': source_reputation_score,
            'weights': self.weights,
            'validation_timestamp': datetime.now().isoformat()
        }
        
        return ValidationResult(
            record_id=record_id,
            score=total_score,
            status=status,
            details=details
        )
    
    def _calculate_completeness_score(self, record: Dict[str, Any]) -> int:
        """Calculate completeness score based on required fields"""
        required_fields = self.ruleset.get('completeness', {}).get('required_fields', [])
        
        if not required_fields:
            return 100  # No requirements means perfect score
        
        present_fields = 0
        for field in required_fields:
            if field in record and record[field] is not None and record[field] != '':
                present_fields += 1
        
        return int((present_fields / len(required_fields)) * 100)
    
    def _calculate_consistency_score(self, record: Dict[str, Any]) -> int:
        """Calculate consistency score based on data format and value validation"""
        consistency_rules = self.ruleset.get('consistency', {})
        field_rules = consistency_rules.get('field_rules', {})
        
        if not field_rules:
            return 100  # No rules means perfect score
        
        total_checks = 0
        passed_checks = 0
        
        for field, rules in field_rules.items():
            if field not in record:
                continue
                
            value = record[field]
            if value is None or value == '':
                continue
            
            # Check data type
            if 'type' in rules:
                total_checks += 1
                if self._validate_type(value, rules['type']):
                    passed_checks += 1
            
            # Check format (regex)
            if 'format' in rules:
                total_checks += 1
                if self._validate_format(value, rules['format']):
                    passed_checks += 1
            
            # Check value constraints
            if 'constraints' in rules:
                total_checks += 1
                if self._validate_constraints(value, rules['constraints']):
                    passed_checks += 1
        
        if total_checks == 0:
            return 100
        
        return int((passed_checks / total_checks) * 100)
    
    def _calculate_source_reputation_score(self, record: Dict[str, Any]) -> int:
        """Calculate source reputation score based on source trustworthiness"""
        source_reputation = self.ruleset.get('source_reputation', {})
        source_field = source_reputation.get('source_field', 'source')
        reputation_scores = source_reputation.get('reputation_scores', {})
        
        if source_field not in record:
            return 0  # No source means no reputation
        
        source = record[source_field]
        return reputation_scores.get(source, 50)  # Default score for unknown sources
    
    def _validate_type(self, value: Any, expected_type: str) -> bool:
        """Validate that value matches expected type"""
        type_mapping = {
            'string': str,
            'integer': int,
            'float': float,
            'boolean': bool,
            'date': str  # Dates are typically strings in JSON
        }
        
        if expected_type not in type_mapping:
            return True  # Unknown type, assume valid
        
        try:
            if expected_type == 'date':
                # Try to parse as date
                datetime.fromisoformat(value.replace('Z', '+00:00'))
                return True
            else:
                return isinstance(value, type_mapping[expected_type])
        except (ValueError, TypeError):
            return False
    
    def _validate_format(self, value: Any, format_pattern: str) -> bool:
        """Validate value against regex format pattern"""
        try:
            return bool(re.match(format_pattern, str(value)))
        except re.error:
            logger.warning(f"Invalid regex pattern: {format_pattern}")
            return True  # Invalid regex, assume valid
    
    def _validate_constraints(self, value: Any, constraints: Dict[str, Any]) -> bool:
        """Validate value against constraints"""
        try:
            # Min/Max constraints for numeric values
            if 'min' in constraints and isinstance(value, (int, float)) and value < constraints['min']:
                return False
            
            if 'max' in constraints and isinstance(value, (int, float)) and value > constraints['max']:
                return False
            
            # Enum constraints
            if 'enum' in constraints:
                if value not in constraints['enum']:
                    return False
            
            # String length constraints
            if 'min_length' in constraints and isinstance(value, str):
                if len(value) < constraints['min_length']:
                    return False
            
            if 'max_length' in constraints and isinstance(value, str):
                if len(value) > constraints['max_length']:
                    return False
            
            return True
        except (TypeError, ValueError):
            return False
    
    def _determine_status(self, score: int) -> str:
        """Determine status based on score"""
        thresholds = self.ruleset.get('status_thresholds', {
            'excellent': 90,
            'good': 75,
            'fair': 60,
            'poor': 0
        })
        
        if score >= thresholds.get('excellent', 90):
            return 'excellent'
        elif score >= thresholds.get('good', 75):
            return 'good'
        elif score >= thresholds.get('fair', 60):
            return 'fair'
        else:
            return 'poor'
    
    def validate_batch(self, records: List[Dict[str, Any]]) -> List[ValidationResult]:
        """Validate multiple records in batch"""
        results = []
        for record in records:
            try:
                result = self.validate_record(record)
                results.append(result)
            except Exception as e:
                logger.error(f"Error validating record {record.get('record_id', 'unknown')}: {e}")
                # Create error result
                results.append(ValidationResult(
                    record_id=record.get('record_id', 'unknown'),
                    score=0,
                    status='error',
                    details={'error': str(e)}
                ))
        return results


def main():
    """Example usage of the ESG Data Validator"""
    # Initialize validator
    validator = ESGDataValidator('esg_ruleset.yaml')
    
    # Example ESG record
    sample_record = {
        "record_id": "ESG-2024-001",
        "company_name": "Green Energy Corp",
        "carbon_emissions": 150.5,
        "renewable_energy_percentage": 85.2,
        "employee_satisfaction_score": 4.2,
        "diversity_index": 0.78,
        "governance_score": 92,
        "source": "verified_auditor",
        "reporting_date": "2024-01-15",
        "industry": "renewable_energy"
    }
    
    # Validate record
    result = validator.validate_record(sample_record)
    
    # Output result in requested format
    output = {
        "record_id": result.record_id,
        "score": result.score,
        "status": result.status
    }
    
    print(json.dumps(output, indent=2))
    print("\nDetailed validation results:")
    print(f"Completeness: {result.details['completeness_score']}")
    print(f"Consistency: {result.details['consistency_score']}")
    print(f"Source Reputation: {result.details['source_reputation_score']}")


if __name__ == "__main__":
    main()
