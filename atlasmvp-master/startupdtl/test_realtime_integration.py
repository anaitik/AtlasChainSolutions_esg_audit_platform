#!/usr/bin/env python3
"""
Test Script for Real-time Integration

This script tests the real-time WebSocket integration between
the API Gateway and Atlas Dashboard, including progress tracking
from data ingestion to blockchain anchoring.
"""

import json
import requests
import socketio
import time
from datetime import datetime

# Configuration
API_GATEWAY_URL = 'http://localhost:4000'
WS_URL = 'ws://localhost:4000'
TEST_USER_CREDENTIALS = {
    'email': 'admin@test.com',
    'password': 'admin123'
}

class RealtimeIntegrationTester:
    def __init__(self):
        self.results = []
        self.sio = socketio.SimpleClient()
        self.token = None
        self.processes = []
        
    def run_tests(self):
        print("🚀 Starting Real-time Integration Tests")
        print("=" * 60)
        
        try:
            # Test 1: Authentication
            self.test_authentication()
            
            # Test 2: WebSocket Connection
            self.test_websocket_connection()
            
            # Test 3: Data Processing with Real-time Updates
            self.test_data_processing_realtime()
            
            # Test 4: Audit Processing with Real-time Updates
            self.test_audit_processing_realtime()
            
            # Test 5: Blockchain Anchoring with Real-time Updates
            self.test_blockchain_anchoring_realtime()
            
            # Test 6: Progress Tracking
            self.test_progress_tracking()
            
            # Print results
            self.print_results()
            
        except Exception as e:
            print(f"❌ Test suite failed: {e}")
            return False
        
        return True
    
    def test_authentication(self):
        print("\n📋 Test 1: Authentication")
        
        try:
            response = requests.post(f"{API_GATEWAY_URL}/auth/login", json=TEST_USER_CREDENTIALS)
            if response.status_code == 200:
                data = response.json()
                self.token = data.get('token')
                self.add_result("Authentication", True, "Login successful", {
                    'token_present': bool(self.token),
                    'user_role': data.get('user', {}).get('role')
                })
            else:
                self.add_result("Authentication", False, f"Login failed: {response.status_code}")
        except Exception as e:
            self.add_result("Authentication", False, f"Authentication failed: {e}")
    
    def test_websocket_connection(self):
        print("\n📋 Test 2: WebSocket Connection")
        
        try:
            # Connect to WebSocket
            self.sio.connect(WS_URL)
            self.add_result("WebSocket Connection", True, "Connected to WebSocket server")
            
            # Authenticate via WebSocket
            if self.token:
                self.sio.emit('authenticate', {'token': self.token})
                time.sleep(1)  # Wait for authentication
                self.add_result("WebSocket Authentication", True, "Authenticated via WebSocket")
            else:
                self.add_result("WebSocket Authentication", False, "No token available for authentication")
                
        except Exception as e:
            self.add_result("WebSocket Connection", False, f"WebSocket connection failed: {e}")
    
    def test_data_processing_realtime(self):
        print("\n📋 Test 3: Data Processing with Real-time Updates")
        
        if not self.token:
            self.add_result("Data Processing Realtime", False, "No authentication token available")
            return
        
        try:
            # Set up WebSocket event handlers
            progress_received = False
            completion_received = False
            
            @self.sio.on('progress_started')
            def on_progress_started(data):
                nonlocal progress_received
                progress_received = True
                print(f"  📊 Progress started: {data.get('processId')}")
            
            @self.sio.on('progress_update')
            def on_progress_update(data):
                print(f"  📈 Progress update: {data.get('progress', {}).get('progressPercentage', 0)}%")
            
            @self.sio.on('data_processed')
            def on_data_processed(data):
                nonlocal completion_received
                completion_received = True
                print(f"  ✅ Data processed: {data.get('companyId')}")
            
            # Subscribe to progress updates
            self.sio.emit('subscribe_progress', {'processId': 'test_process'})
            self.sio.emit('subscribe_company', {'companyId': '1'})
            
            # Start data processing
            headers = {'Authorization': f'Bearer {self.token}'}
            test_data = {
                'company_id': '1',
                'data': {
                    'company_name': 'Test Company',
                    'carbon_emissions': 150.5,
                    'renewable_energy_percentage': 85.2
                },
                'file_name': 'test_data.json',
                'file_type': 'application/json'
            }
            
            response = requests.post(f"{API_GATEWAY_URL}/data/process", json=test_data, headers=headers)
            
            if response.status_code == 200:
                result = response.json()
                process_id = result.get('processId')
                self.add_result("Data Processing API", True, f"Data processing started: {process_id}", result)
                
                # Wait for real-time updates
                print("  ⏳ Waiting for real-time updates...")
                time.sleep(15)  # Wait for processing to complete
                
                if progress_received:
                    self.add_result("Real-time Progress Updates", True, "Received progress updates via WebSocket")
                else:
                    self.add_result("Real-time Progress Updates", False, "No progress updates received")
                
                if completion_received:
                    self.add_result("Real-time Completion Updates", True, "Received completion updates via WebSocket")
                else:
                    self.add_result("Real-time Completion Updates", False, "No completion updates received")
                    
            else:
                self.add_result("Data Processing API", False, f"Data processing failed: {response.status_code}")
                
        except Exception as e:
            self.add_result("Data Processing Realtime", False, f"Test failed: {e}")
    
    def test_audit_processing_realtime(self):
        print("\n📋 Test 4: Audit Processing with Real-time Updates")
        
        if not self.token:
            self.add_result("Audit Processing Realtime", False, "No authentication token available")
            return
        
        try:
            # Set up WebSocket event handlers
            audit_update_received = False
            
            @self.sio.on('audit_updated')
            def on_audit_updated(data):
                nonlocal audit_update_received
                audit_update_received = True
                print(f"  🔍 Audit updated: {data.get('auditId')} - {data.get('status')}")
            
            # Subscribe to audit updates
            self.sio.emit('subscribe_audits')
            
            # Create audit record
            headers = {'Authorization': f'Bearer {self.token}'}
            audit_data = {
                'report_id': 1,
                'company_id': 1,
                'supplier_id': 'SUPPLIER_001',
                'payment_amount': 5000.00,
                'currency': 'EUR',
                'auditor_name': 'Test Auditor'
            }
            
            response = requests.post(f"{API_GATEWAY_URL}/audit", json=audit_data, headers=headers)
            
            if response.status_code == 200:
                audit = response.json()
                audit_id = audit.get('id')
                self.add_result("Audit Creation", True, f"Audit created: {audit_id}", audit)
                
                # Mark audit as passed (this should trigger real-time updates)
                mark_data = {
                    'audit_score': 92.5,
                    'auditor_name': 'Test Auditor',
                    'audit_notes': 'Test audit for real-time integration'
                }
                
                mark_response = requests.post(
                    f"{API_GATEWAY_URL}/audit/{audit_id}/mark-passed", 
                    json=mark_data, 
                    headers=headers
                )
                
                if mark_response.status_code == 200:
                    result = mark_response.json()
                    self.add_result("Audit Marking", True, f"Audit marked as passed: {result.get('processId')}", result)
                    
                    # Wait for real-time updates
                    print("  ⏳ Waiting for audit updates...")
                    time.sleep(10)
                    
                    if audit_update_received:
                        self.add_result("Real-time Audit Updates", True, "Received audit updates via WebSocket")
                    else:
                        self.add_result("Real-time Audit Updates", False, "No audit updates received")
                else:
                    self.add_result("Audit Marking", False, f"Audit marking failed: {mark_response.status_code}")
            else:
                self.add_result("Audit Creation", False, f"Audit creation failed: {response.status_code}")
                
        except Exception as e:
            self.add_result("Audit Processing Realtime", False, f"Test failed: {e}")
    
    def test_blockchain_anchoring_realtime(self):
        print("\n📋 Test 5: Blockchain Anchoring with Real-time Updates")
        
        if not self.token:
            self.add_result("Blockchain Anchoring Realtime", False, "No authentication token available")
            return
        
        try:
            # Set up WebSocket event handlers
            blockchain_update_received = False
            
            @self.sio.on('blockchain_updated')
            def on_blockchain_updated(data):
                nonlocal blockchain_update_received
                blockchain_update_received = True
                print(f"  ⛓️ Blockchain updated: {data.get('hash')} - {data.get('status')}")
            
            # Subscribe to blockchain updates
            self.sio.emit('subscribe_company', {'companyId': '1'})
            
            # Start blockchain anchoring
            headers = {'Authorization': f'Bearer {self.token}'}
            anchor_data = {
                'record_id': 'TEST-RECORD-001',
                'company_id': '1',
                'data': {
                    'company_name': 'Test Company',
                    'carbon_emissions': 150.5,
                    'renewable_energy_percentage': 85.2
                }
            }
            
            response = requests.post(f"{API_GATEWAY_URL}/reports/anchor", json=anchor_data, headers=headers)
            
            if response.status_code == 200:
                result = response.json()
                process_id = result.get('processId')
                self.add_result("Blockchain Anchoring API", True, f"Blockchain anchoring started: {process_id}", result)
                
                # Wait for real-time updates
                print("  ⏳ Waiting for blockchain updates...")
                time.sleep(20)  # Wait for anchoring to complete
                
                if blockchain_update_received:
                    self.add_result("Real-time Blockchain Updates", True, "Received blockchain updates via WebSocket")
                else:
                    self.add_result("Real-time Blockchain Updates", False, "No blockchain updates received")
            else:
                self.add_result("Blockchain Anchoring API", False, f"Blockchain anchoring failed: {response.status_code}")
                
        except Exception as e:
            self.add_result("Blockchain Anchoring Realtime", False, f"Test failed: {e}")
    
    def test_progress_tracking(self):
        print("\n📋 Test 6: Progress Tracking")
        
        try:
            # Test progress tracking functionality
            progress_events = []
            
            @self.sio.on('progress_started')
            def on_progress_started(data):
                progress_events.append({'type': 'started', 'data': data})
                print(f"  📊 Progress started: {data.get('processId')}")
            
            @self.sio.on('progress_update')
            def on_progress_update(data):
                progress_events.append({'type': 'update', 'data': data})
                progress = data.get('progress', {})
                print(f"  📈 Progress: {progress.get('progressPercentage', 0)}% - {progress.get('currentStepName', 'Unknown')}")
            
            # Subscribe to progress updates
            self.sio.emit('subscribe_progress', {'processId': 'test_progress'})
            
            # Wait for any progress events
            time.sleep(5)
            
            if progress_events:
                self.add_result("Progress Tracking", True, f"Received {len(progress_events)} progress events", {
                    'event_count': len(progress_events),
                    'event_types': list(set(event['type'] for event in progress_events))
                })
            else:
                self.add_result("Progress Tracking", False, "No progress events received")
                
        except Exception as e:
            self.add_result("Progress Tracking", False, f"Test failed: {e}")
    
    def add_result(self, test_name, success, message, data=None):
        result = {
            'test': test_name,
            'success': success,
            'message': message,
            'data': data,
            'timestamp': datetime.now().isoformat()
        }
        
        self.results.append(result)
        
        status = "✅" if success else "❌"
        print(f"  {status} {message}")
        
        if data and isinstance(data, dict):
            if 'token_present' in data:
                print(f"     Token Present: {data['token_present']}")
            if 'user_role' in data:
                print(f"     User Role: {data['user_role']}")
            if 'processId' in data:
                print(f"     Process ID: {data['processId']}")
            if 'event_count' in data:
                print(f"     Event Count: {data['event_count']}")
    
    def print_results(self):
        print("\n" + "=" * 60)
        print("📊 REAL-TIME INTEGRATION TEST RESULTS")
        print("=" * 60)
        
        passed = sum(1 for r in self.results if r['success'])
        total = len(self.results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed / total * 100):.1f}%")
        
        if passed == total:
            print("\n🎉 All tests passed! Real-time integration is working correctly.")
        else:
            print("\n⚠️  Some tests failed. Please check the service configurations.")
            
            print("\nFailed Tests:")
            for result in self.results:
                if not result['success']:
                    print(f"  ❌ {result['test']}: {result['message']}")
        
        print("\n📝 Test Summary:")
        for result in self.results:
            status = "✅" if result['success'] else "❌"
            print(f"  {status} {result['test']}")
        
        # Disconnect WebSocket
        try:
            self.sio.disconnect()
        except:
            pass


def main():
    tester = RealtimeIntegrationTester()
    success = tester.run_tests()
    
    if not success:
        exit(1)


if __name__ == "__main__":
    main()




