"""Test client for Atlas IoT Gateway."""

import json
import requests
import time
from datetime import datetime, timezone
import paho.mqtt.client as mqtt


class IoTGatewayTestClient:
    """Test client for the IoT Gateway."""
    
    def __init__(self, base_url="http://localhost:8000"):
        self.base_url = base_url
        self.mqtt_client = None
    
    def test_health_check(self):
        """Test health check endpoint."""
        print("Testing health check...")
        try:
            response = requests.get(f"{self.base_url}/health")
            print(f"Health check status: {response.status_code}")
            print(f"Response: {response.json()}")
            return response.status_code == 200
        except Exception as e:
            print(f"Health check failed: {e}")
            return False
    
    def test_single_event(self):
        """Test single event ingestion."""
        print("\nTesting single event ingestion...")
        
        event_data = {
            "device_id": "sensor_001",
            "event_type": "sensor_reading",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "metrics": {
                "temperature": 25.5,
                "humidity": 60.0,
                "pressure": 1013.25
            },
            "location": {
                "latitude": 40.7128,
                "longitude": -74.0060
            },
            "metadata": {
                "firmware_version": "1.2.3",
                "battery_level": 85
            }
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/api/v1/events",
                json=event_data
            )
            print(f"Single event status: {response.status_code}")
            print(f"Response: {response.json()}")
            return response.status_code == 200
        except Exception as e:
            print(f"Single event test failed: {e}")
            return False
    
    def test_batch_events(self):
        """Test batch event ingestion."""
        print("\nTesting batch event ingestion...")
        
        events = []
        for i in range(5):
            event = {
                "device_id": f"sensor_{i:03d}",
                "event_type": "sensor_reading",
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "metrics": {
                    "temperature": 20.0 + i,
                    "humidity": 50.0 + i * 2
                }
            }
            events.append(event)
        
        try:
            response = requests.post(
                f"{self.base_url}/api/v1/events/batch",
                json=events
            )
            print(f"Batch events status: {response.status_code}")
            print(f"Response: {response.json()}")
            return response.status_code == 200
        except Exception as e:
            print(f"Batch events test failed: {e}")
            return False
    
    def test_raw_data(self):
        """Test raw data ingestion."""
        print("\nTesting raw data ingestion...")
        
        raw_data = {
            "device_id": "raw_sensor_001",
            "event_type": "alarm",
            "metrics": {
                "temperature": 85.0,
                "alarm_type": "high_temperature"
            },
            "metadata": {
                "severity": "critical"
            }
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/api/v1/events/raw",
                json=raw_data
            )
            print(f"Raw data status: {response.status_code}")
            print(f"Response: {response.json()}")
            return response.status_code == 200
        except Exception as e:
            print(f"Raw data test failed: {e}")
            return False
    
    def test_mqtt_publishing(self):
        """Test MQTT message publishing."""
        print("\nTesting MQTT publishing...")
        
        def on_connect(client, userdata, flags, rc):
            print(f"MQTT connected with result code {rc}")
        
        def on_publish(client, userdata, mid):
            print(f"MQTT message published: {mid}")
        
        try:
            self.mqtt_client = mqtt.Client()
            self.mqtt_client.on_connect = on_connect
            self.mqtt_client.on_publish = on_publish
            
            self.mqtt_client.connect("localhost", 1883, 60)
            self.mqtt_client.loop_start()
            
            # Publish test messages
            for i in range(3):
                topic = f"sensors/device_{i:03d}/temperature"
                payload = json.dumps({
                    "temperature": 20.0 + i * 5,
                    "timestamp": datetime.now(timezone.utc).isoformat()
                })
                
                self.mqtt_client.publish(topic, payload)
                print(f"Published to {topic}: {payload}")
                time.sleep(1)
            
            time.sleep(2)  # Wait for messages to be processed
            self.mqtt_client.loop_stop()
            self.mqtt_client.disconnect()
            
            return True
            
        except Exception as e:
            print(f"MQTT test failed: {e}")
            return False
    
    def run_all_tests(self):
        """Run all tests."""
        print("Starting Atlas IoT Gateway Tests")
        print("=" * 50)
        
        tests = [
            ("Health Check", self.test_health_check),
            ("Single Event", self.test_single_event),
            ("Batch Events", self.test_batch_events),
            ("Raw Data", self.test_raw_data),
            ("MQTT Publishing", self.test_mqtt_publishing)
        ]
        
        results = []
        for test_name, test_func in tests:
            try:
                result = test_func()
                results.append((test_name, result))
            except Exception as e:
                print(f"{test_name} failed with exception: {e}")
                results.append((test_name, False))
        
        print("\n" + "=" * 50)
        print("Test Results:")
        for test_name, result in results:
            status = "PASS" if result else "FAIL"
            print(f"{test_name}: {status}")
        
        passed = sum(1 for _, result in results if result)
        total = len(results)
        print(f"\nOverall: {passed}/{total} tests passed")


if __name__ == "__main__":
    client = IoTGatewayTestClient()
    client.run_all_tests()
