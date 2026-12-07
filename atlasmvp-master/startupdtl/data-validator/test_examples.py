#!/usr/bin/env python3
"""
Test examples and usage cases for the ESG Data Validator Service
"""

import json
from data_validator import ESGDataValidator


def test_example_records():
    """Test various ESG record examples with different quality levels"""
    
    # Initialize validator
    validator = ESGDataValidator('esg_ruleset.yaml')
    
    # Example 1: High-quality record (should score well)
    excellent_record = {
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
    
    # Example 2: Good record with some missing data
    good_record = {
        "record_id": "ESG-2024-002",
        "company_name": "Tech Solutions Inc",
        "carbon_emissions": 200.0,
        "renewable_energy_percentage": 60.5,
        "employee_satisfaction_score": 3.8,
        "diversity_index": 0.65,
        "governance_score": 78,
        "source": "company_report",
        "reporting_date": "2024-01-10",
        "industry": "technology"
    }
    
    # Example 3: Fair record with inconsistencies
    fair_record = {
        "record_id": "ESG-2024-003",
        "company_name": "Manufacturing Co",
        "carbon_emissions": 500.0,
        "renewable_energy_percentage": 25.0,
        "employee_satisfaction_score": 2.5,
        "diversity_index": 0.45,
        "governance_score": 55,
        "source": "self_reported",
        "reporting_date": "2024-01-05",
        "industry": "manufacturing"
    }
    
    # Example 4: Poor record with missing fields and bad data
    poor_record = {
        "record_id": "ESG-2024-004",
        "company_name": "Old Corp",
        "carbon_emissions": -10.0,  # Invalid negative value
        "renewable_energy_percentage": 150.0,  # Invalid > 100%
        "employee_satisfaction_score": 6.0,  # Invalid > 5.0
        "diversity_index": 1.5,  # Invalid > 1.0
        "governance_score": 120,  # Invalid > 100
        "source": "unknown",
        "reporting_date": "invalid-date",  # Invalid date format
        "industry": "invalid_industry"  # Not in enum
    }
    
    # Example 5: Incomplete record
    incomplete_record = {
        "record_id": "ESG-2024-005",
        "company_name": "Partial Data Corp",
        "carbon_emissions": 300.0,
        # Missing most required fields
        "source": "company_report"
    }
    
    # Test all records
    test_records = [
        ("Excellent Record", excellent_record),
        ("Good Record", good_record),
        ("Fair Record", fair_record),
        ("Poor Record", poor_record),
        ("Incomplete Record", incomplete_record)
    ]
    
    print("ESG Data Validator Test Results")
    print("=" * 50)
    
    for name, record in test_records:
        print(f"\n{name}:")
        print("-" * 30)
        
        try:
            result = validator.validate_record(record)
            
            # Output in requested format
            output = {
                "record_id": result.record_id,
                "score": result.score,
                "status": result.status
            }
            
            print(f"Output: {json.dumps(output, indent=2)}")
            print(f"Details:")
            print(f"  Completeness: {result.details['completeness_score']}")
            print(f"  Consistency: {result.details['consistency_score']}")
            print(f"  Source Reputation: {result.details['source_reputation_score']}")
            
        except Exception as e:
            print(f"Error: {e}")


def test_batch_processing():
    """Test batch processing functionality"""
    
    validator = ESGDataValidator('esg_ruleset.yaml')
    
    # Create a batch of records
    batch_records = [
        {
            "record_id": f"BATCH-{i:03d}",
            "company_name": f"Company {i}",
            "carbon_emissions": 100.0 + i * 10,
            "renewable_energy_percentage": 50.0 + i * 5,
            "employee_satisfaction_score": 3.0 + i * 0.1,
            "diversity_index": 0.5 + i * 0.05,
            "governance_score": 60 + i * 5,
            "source": "company_report",
            "reporting_date": "2024-01-15",
            "industry": "technology"
        }
        for i in range(1, 6)
    ]
    
    print("\n\nBatch Processing Test")
    print("=" * 30)
    
    results = validator.validate_batch(batch_records)
    
    for result in results:
        output = {
            "record_id": result.record_id,
            "score": result.score,
            "status": result.status
        }
        print(f"{result.record_id}: Score {result.score}, Status {result.status}")


def test_custom_ruleset():
    """Test with a custom ruleset configuration"""
    
    # Create a custom ruleset for testing
    custom_ruleset = {
        'weights': {
            'completeness': 0.5,
            'consistency': 0.3,
            'source_reputation': 0.2
        },
        'status_thresholds': {
            'excellent': 95,
            'good': 80,
            'fair': 65,
            'poor': 0
        },
        'completeness': {
            'required_fields': ['record_id', 'company_name', 'score']
        },
        'consistency': {
            'field_rules': {
                'score': {
                    'type': 'integer',
                    'constraints': {'min': 0, 'max': 100}
                }
            }
        },
        'source_reputation': {
            'source_field': 'source',
            'reputation_scores': {
                'high_trust': 90,
                'medium_trust': 60,
                'low_trust': 30
            }
        }
    }
    
    # Save custom ruleset
    import yaml
    with open('custom_ruleset.yaml', 'w') as f:
        yaml.dump(custom_ruleset, f)
    
    # Test with custom ruleset
    validator = ESGDataValidator('custom_ruleset.yaml')
    
    test_record = {
        "record_id": "CUSTOM-001",
        "company_name": "Test Company",
        "score": 85,
        "source": "high_trust"
    }
    
    print("\n\nCustom Ruleset Test")
    print("=" * 25)
    
    result = validator.validate_record(test_record)
    
    print(f"Output: {json.dumps({'record_id': result.record_id, 'score': result.score, 'status': result.status}, indent=2)}")
    print("Details:")
    print(f"  Completeness: {result.details['completeness_score']}")
    print(f"  Consistency: {result.details['consistency_score']}")
    print(f"  Source Reputation: {result.details['source_reputation_score']}")
    
    # Clean up
    import os
    os.remove('custom_ruleset.yaml')


if __name__ == "__main__":
    test_example_records()
    test_batch_processing()
    test_custom_ruleset()
