#!/usr/bin/env python3
"""
Simple example demonstrating the ESG Data Validator Service
"""

import json
from data_validator import ESGDataValidator


def main():
    """Demonstrate basic usage of the ESG Data Validator"""
    
    print("ESG Data Validator Service - Example Usage")
    print("=" * 50)
    
    # Initialize the validator
    validator = ESGDataValidator('esg_ruleset.yaml')
    
    # Example ESG record
    esg_record = {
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
    
    print("Input ESG Record:")
    print(json.dumps(esg_record, indent=2))
    
    # Validate the record
    result = validator.validate_record(esg_record)
    
    # Output in the requested format
    output = {
        "record_id": result.record_id,
        "score": result.score,
        "status": result.status
    }
    
    print("\nValidation Result:")
    print(json.dumps(output, indent=2))
    
    print("\nDetailed Scoring:")
    print(f"  Completeness Score: {result.details['completeness_score']}")
    print(f"  Consistency Score: {result.details['consistency_score']}")
    print(f"  Source Reputation Score: {result.details['source_reputation_score']}")
    print(f"  Total Score: {result.score}")
    print(f"  Status: {result.status}")


if __name__ == "__main__":
    main()


