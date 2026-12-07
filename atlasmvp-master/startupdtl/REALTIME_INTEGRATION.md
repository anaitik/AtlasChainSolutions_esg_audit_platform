# Real-time Integration with WebSocket Support

This document describes the real-time integration between the Atlas Dashboard and API Gateway using WebSocket connections for live progress tracking from data ingestion to blockchain anchoring.

## Overview

The real-time integration provides:
- **Live Progress Tracking**: Real-time updates for data processing, audit management, and blockchain anchoring
- **WebSocket Communication**: Bidirectional communication between dashboard and API gateway
- **Event-driven Updates**: Automatic UI updates based on backend processing events
- **Multi-process Monitoring**: Track multiple processes simultaneously
- **Role-based Subscriptions**: Different users see relevant updates based on their roles

## Architecture

```
Atlas Dashboard ←→ WebSocket ←→ API Gateway ←→ Microservices
     ↓              ↓              ↓              ↓
Real-time UI   Socket.IO    Progress Tracking   Processing
Components     Events       Service             Services
```

## WebSocket Events

### Client to Server Events

| Event | Description | Parameters |
|-------|-------------|------------|
| `authenticate` | Authenticate WebSocket connection | `{token: string}` |
| `subscribe_progress` | Subscribe to progress updates | `{processId: string}` |
| `subscribe_company` | Subscribe to company updates | `{companyId: string}` |
| `subscribe_audits` | Subscribe to audit updates | `{}` |
| `subscribe_payments` | Subscribe to payment updates | `{}` |

### Server to Client Events

| Event | Description | Data Structure |
|-------|-------------|----------------|
| `progress_started` | Process started | `{processId, processType, progress}` |
| `progress_update` | Progress update | `{processId, step, status, progress, data}` |
| `data_processed` | Data processing completed | `{companyId, data, timestamp}` |
| `audit_updated` | Audit status changed | `{auditId, status, data, timestamp}` |
| `blockchain_updated` | Blockchain anchoring completed | `{companyId, hash, status, data, timestamp}` |
| `payment_updated` | Payment processing completed | `{paymentId, status, data, timestamp}` |

## Progress Tracking

### Process Types

1. **Data Processing** (`data_processing`)
   - Data Validation
   - Schema Mapping
   - Data Validation
   - Report Generation
   - Blockchain Anchoring

2. **Audit Processing** (`audit_processing`)
   - Audit Creation
   - Audit Processing
   - Audit Completion
   - Payment Processing

3. **Blockchain Anchoring** (`blockchain_anchoring`)
   - Data Preparation
   - Network Connection
   - Transaction Creation
   - Blockchain Submission
   - Confirmation

### Progress Data Structure

```typescript
interface ProgressUpdate {
  processId: string;
  step: number;
  status: string;
  progress: {
    processId: string;
    processType: string;
    status: string;
    currentStep: number;
    totalSteps: number;
    progressPercentage: number;
    elapsedTime: number;
    currentStepName: string;
  };
  data: any;
}
```

## Dashboard Components

### ProgressTracker Component

Real-time progress tracking component that displays:
- Current step and progress percentage
- Elapsed time
- Step-by-step progress visualization
- Error handling and completion status

```tsx
<ProgressTracker
  processId="process_123"
  companyId="company_1"
  onProgressUpdate={(progress) => {
    console.log('Progress:', progress);
  }}
  onProgressComplete={(data) => {
    console.log('Completed:', data);
  }}
  onProgressError={(error) => {
    console.log('Error:', error);
  }}
/>
```

### RealtimeDashboard Component

Comprehensive real-time dashboard showing:
- Active processes
- Recent activity feed
- Data processing updates
- Audit updates
- Blockchain updates
- Payment updates

```tsx
<RealtimeDashboard
  companyId="company_1"
  userId="user_123"
/>
```

## API Integration

### Data Processing

```typescript
// Start data processing with real-time tracking
const response = await dataAPI.processData({
  company_id: '1',
  data: fileContent,
  file_name: 'data.csv',
  file_type: 'text/csv'
});

// Response includes WebSocket connection info
{
  processId: 'process_123',
  message: 'Data processing started',
  status: 'processing',
  websocket: {
    endpoint: 'ws://localhost:4000',
    events: ['progress_started', 'progress_update', 'data_processed']
  }
}
```

### Audit Management

```typescript
// Mark audit as passed with real-time updates
const response = await auditAPI.markAuditPassed(auditId, {
  audit_score: 92.5,
  auditor_name: 'John Doe',
  audit_notes: 'Audit completed successfully'
});

// Response includes WebSocket connection info
{
  processId: 'audit_123_1640995200000',
  auditId: 123,
  message: 'Audit processing started',
  status: 'processing',
  websocket: {
    endpoint: 'ws://localhost:4000',
    events: ['progress_started', 'progress_update', 'audit_updated']
  }
}
```

### Blockchain Anchoring

```typescript
// Anchor data to blockchain with real-time tracking
const response = await reportsAPI.anchorData({
  record_id: 'RECORD-001',
  company_id: '1',
  data: esgData
});

// Response includes WebSocket connection info
{
  processId: 'anchor_RECORD-001_1640995200000',
  record_id: 'RECORD-001',
  company_id: '1',
  message: 'Blockchain anchoring started',
  status: 'processing',
  websocket: {
    endpoint: 'ws://localhost:4000',
    events: ['progress_started', 'progress_update', 'blockchain_updated']
  }
}
```

## WebSocket Service Usage

### Connection Setup

```typescript
import { websocketService } from '../services/websocketService';

// Connect to WebSocket
websocketService.connect();

// Authenticate
const token = localStorage.getItem('accessToken');
websocketService.authenticate(token);
```

### Event Subscriptions

```typescript
// Subscribe to progress updates
websocketService.subscribeToProgress('process_123', (progress) => {
  console.log('Progress update:', progress);
});

// Subscribe to company updates
websocketService.subscribeToCompany('company_1', (data) => {
  console.log('Company update:', data);
});

// Subscribe to audit updates
websocketService.subscribeToAudits((audit) => {
  console.log('Audit update:', audit);
});

// Subscribe to blockchain updates
websocketService.subscribeToBlockchainUpdates((blockchain) => {
  console.log('Blockchain update:', blockchain);
});
```

### Event Cleanup

```typescript
// Unsubscribe from events
websocketService.unsubscribeFromProgress('process_123');
websocketService.unsubscribeFromCompany('company_1');
websocketService.unsubscribeFromAudits();
websocketService.unsubscribeFromBlockchainUpdates();

// Disconnect
websocketService.disconnect();
```

## Real-time Features

### Live Progress Bars

- Real-time progress percentage updates
- Step-by-step progress visualization
- Elapsed time tracking
- Current step name display
- Error state handling

### Activity Feeds

- Recent activity timeline
- Event type categorization
- Timestamp tracking
- Data payload display
- Filtering by event type

### Multi-process Monitoring

- Track multiple processes simultaneously
- Process status overview
- Individual process details
- Process completion notifications
- Error handling and recovery

### Role-based Updates

- **Admin**: All updates and processes
- **Auditor**: Audit and report updates
- **Supplier**: Company-specific updates
- **Company**: Own data processing updates

## Configuration

### Environment Variables

```bash
# API Gateway
REACT_APP_API_URL=http://localhost:4000
REACT_APP_WS_URL=ws://localhost:4000

# WebSocket Configuration
WEBSOCKET_TIMEOUT=30000
WEBSOCKET_RECONNECT_ATTEMPTS=5
WEBSOCKET_RECONNECT_DELAY=1000
```

### WebSocket Service Configuration

```typescript
const websocketService = new WebSocketService({
  url: process.env.REACT_APP_WS_URL || 'ws://localhost:4000',
  options: {
    transports: ['websocket', 'polling'],
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000
  }
});
```

## Error Handling

### Connection Errors

- Automatic reconnection attempts
- Connection status indicators
- Fallback to polling if WebSocket fails
- User notification of connection issues

### Process Errors

- Error state visualization
- Error message display
- Retry mechanisms
- Process cleanup on errors

### Authentication Errors

- Token validation
- Automatic re-authentication
- Session timeout handling
- Redirect to login on auth failure

## Performance Considerations

### Connection Management

- Single WebSocket connection per user
- Connection pooling for multiple processes
- Automatic cleanup of completed processes
- Memory management for event listeners

### Event Optimization

- Debounced progress updates
- Batched event processing
- Selective event subscriptions
- Event cleanup on component unmount

### Scalability

- Horizontal scaling support
- Load balancing for WebSocket connections
- Redis for multi-instance communication
- Message queuing for high-volume events

## Testing

### Manual Testing

```bash
# Test WebSocket connection
python test_realtime_integration.py

# Test specific features
curl -X POST http://localhost:4000/data/process \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"company_id": "1", "data": {...}}'
```

### Automated Testing

- WebSocket connection tests
- Event emission tests
- Progress tracking tests
- Error handling tests
- Performance tests

## Troubleshooting

### Common Issues

1. **WebSocket Connection Failed**
   - Check API Gateway is running
   - Verify WebSocket URL configuration
   - Check firewall settings
   - Test with WebSocket client

2. **No Progress Updates**
   - Verify authentication token
   - Check process ID subscription
   - Monitor WebSocket events
   - Check service connectivity

3. **Authentication Errors**
   - Verify JWT token validity
   - Check token expiration
   - Refresh authentication
   - Clear localStorage

4. **Performance Issues**
   - Monitor WebSocket message volume
   - Check for memory leaks
   - Optimize event handlers
   - Implement connection pooling

### Debug Mode

Enable debug logging for WebSocket events:

```typescript
// Enable WebSocket debugging
localStorage.setItem('debug', 'socket.io-client:*');

// Monitor all events
websocketService.socket.onAny((event, ...args) => {
  console.log('WebSocket Event:', event, args);
});
```

## Future Enhancements

1. **Advanced Analytics**: Real-time performance metrics and analytics
2. **Custom Dashboards**: User-configurable real-time dashboards
3. **Mobile Support**: Real-time updates for mobile applications
4. **Offline Support**: Queue events when offline, sync when reconnected
5. **Push Notifications**: Browser notifications for important events
6. **Collaborative Features**: Real-time collaboration on processes
7. **Advanced Filtering**: Complex event filtering and search
8. **Historical Data**: Store and replay historical events
9. **Machine Learning**: Predictive analytics for process completion
10. **Integration APIs**: Third-party system integration via WebSocket




