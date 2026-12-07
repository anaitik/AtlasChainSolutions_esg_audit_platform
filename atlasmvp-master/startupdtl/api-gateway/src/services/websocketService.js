const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

class WebSocketService {
    constructor(server) {
        this.io = new Server(server, {
            cors: {
                origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
                methods: ['GET', 'POST']
            }
        });

        this.connectedUsers = new Map();
        this.progressTracking = new Map();

        this.setupEventHandlers();
    }

    setupEventHandlers() {
        this.io.on('connection', (socket) => {
            console.log(`Client connected: ${socket.id}`);

            // Handle authentication
            socket.on('authenticate', (data) => {
                try {
                    const decoded = jwt.verify(data.token, process.env.JWT_SECRET || 'fallback-secret-key');
                    socket.userId = decoded.userId;
                    socket.userRole = decoded.role;
                    socket.companyId = decoded.companyId;

                    this.connectedUsers.set(socket.userId, socket);
                    socket.emit('authenticated', { success: true, userId: socket.userId });

                    console.log(`User authenticated: ${socket.userId} (${socket.userRole})`);
                } catch (error) {
                    socket.emit('authentication_error', { message: 'Invalid token' });
                    socket.disconnect();
                }
            });

            // Handle progress tracking subscription
            socket.on('subscribe_progress', (data) => {
                const { processId } = data;
                if (processId) {
                    socket.join(`progress_${processId}`);
                    console.log(`Socket ${socket.id} subscribed to progress for process ${processId}`);
                }
            });

            // Handle company-specific updates subscription
            socket.on('subscribe_company', (data) => {
                const { companyId } = data;
                if (companyId && socket.companyId === companyId) {
                    socket.join(`company_${companyId}`);
                    console.log(`Socket ${socket.id} subscribed to company ${companyId} updates`);
                }
            });

            // Handle audit updates subscription
            socket.on('subscribe_audits', (data) => {
                if (socket.userRole === 'admin' || socket.userRole === 'auditor') {
                    socket.join('audit_updates');
                    console.log(`Socket ${socket.id} subscribed to audit updates`);
                }
            });

            // Handle payment updates subscription
            socket.on('subscribe_payments', (data) => {
                if (socket.userRole === 'admin' || socket.userRole === 'auditor') {
                    socket.join('payment_updates');
                    console.log(`Socket ${socket.id} subscribed to payment updates`);
                }
            });

            // Handle disconnection
            socket.on('disconnect', () => {
                if (socket.userId) {
                    this.connectedUsers.delete(socket.userId);
                    console.log(`User disconnected: ${socket.userId}`);
                }
            });
        });
    }

    // Progress tracking methods
    startProgressTracking(processId, userId, processType, initialData = {}) {
        const progress = {
            processId,
            userId,
            processType,
            status: 'started',
            currentStep: 0,
            totalSteps: this.getTotalSteps(processType),
            steps: this.getProcessSteps(processType),
            startTime: new Date(),
            data: initialData,
            updates: []
        };

        this.progressTracking.set(processId, progress);

        // Emit to user
        this.emitToUser(userId, 'progress_started', {
            processId,
            processType,
            progress
        });

        return progress;
    }

    updateProgress(processId, step, status, data = {}) {
        const progress = this.progressTracking.get(processId);
        if (!progress) return;

        progress.currentStep = step;
        progress.status = status;
        progress.data = {...progress.data, ...data };
        progress.updates.push({
            step,
            status,
            timestamp: new Date(),
            data
        });

        // Emit to all subscribers of this process
        this.io.to(`progress_${processId}`).emit('progress_update', {
            processId,
            step,
            status,
            progress: this.getProgressSummary(progress),
            data
        });

        // If completed, clean up after delay
        if (status === 'completed' || status === 'failed') {
            setTimeout(() => {
                this.progressTracking.delete(processId);
            }, 300000); // 5 minutes
        }
    }

    completeProgress(processId, finalData = {}) {
        this.updateProgress(processId, this.getTotalSteps(this.progressTracking.get(processId) ? .processType), 'completed', finalData);
    }

    failProgress(processId, error) {
        this.updateProgress(processId, this.progressTracking.get(processId) ? .currentStep || 0, 'failed', { error: error.message });
    }

    // Data processing pipeline progress
    trackDataProcessing(processId, userId, data) {
        const progress = this.startProgressTracking(processId, userId, 'data_processing', data);

        // Simulate data processing steps
        setTimeout(() => {
            this.updateProgress(processId, 1, 'processing', { step: 'Data received and validated' });
        }, 1000);

        setTimeout(() => {
            this.updateProgress(processId, 2, 'processing', { step: 'Schema mapping in progress' });
        }, 3000);

        setTimeout(() => {
            this.updateProgress(processId, 3, 'processing', { step: 'Data validation completed' });
        }, 5000);

        setTimeout(() => {
            this.updateProgress(processId, 4, 'processing', { step: 'Generating ESG report' });
        }, 7000);

        setTimeout(() => {
            this.updateProgress(processId, 5, 'processing', { step: 'Anchoring to blockchain' });
        }, 10000);

        setTimeout(() => {
            this.completeProgress(processId, {
                reportId: 'REPORT-001',
                hash: '0x1234567890abcdef',
                hederaTxId: 'HEDERA-TX-001'
            });
        }, 12000);

        return progress;
    }

    // Audit processing pipeline progress
    trackAuditProcessing(processId, userId, auditData) {
        const progress = this.startProgressTracking(processId, userId, 'audit_processing', auditData);

        setTimeout(() => {
            this.updateProgress(processId, 1, 'processing', { step: 'Audit record created' });
        }, 1000);

        setTimeout(() => {
            this.updateProgress(processId, 2, 'processing', { step: 'Audit in progress' });
        }, 3000);

        setTimeout(() => {
            this.updateProgress(processId, 3, 'processing', { step: 'Audit completed - marking as passed' });
        }, 8000);

        setTimeout(() => {
            this.updateProgress(processId, 4, 'processing', { step: 'Payment webhook triggered' });
        }, 10000);

        setTimeout(() => {
            this.completeProgress(processId, {
                auditId: auditData.auditId,
                paymentId: 'PAYMENT-001',
                status: 'completed'
            });
        }, 12000);

        return progress;
    }

    // Blockchain anchoring progress
    trackBlockchainAnchoring(processId, userId, anchorData) {
        const progress = this.startProgressTracking(processId, userId, 'blockchain_anchoring', anchorData);

        setTimeout(() => {
            this.updateProgress(processId, 1, 'processing', { step: 'Preparing data for anchoring' });
        }, 1000);

        setTimeout(() => {
            this.updateProgress(processId, 2, 'processing', { step: 'Connecting to Hedera network' });
        }, 3000);

        setTimeout(() => {
            this.updateProgress(processId, 3, 'processing', { step: 'Creating transaction' });
        }, 5000);

        setTimeout(() => {
            this.updateProgress(processId, 4, 'processing', { step: 'Submitting to blockchain' });
        }, 7000);

        setTimeout(() => {
            this.updateProgress(processId, 5, 'processing', { step: 'Waiting for confirmation' });
        }, 10000);

        setTimeout(() => {
            this.completeProgress(processId, {
                hash: '0x' + Math.random().toString(16).substr(2, 8),
                hederaTxId: 'HEDERA-' + Math.random().toString(36).substr(2, 9).toUpperCase(),
                blockHash: 'BLOCK-' + Math.random().toString(36).substr(2, 9).toUpperCase()
            });
        }, 15000);

        return progress;
    }

    // Utility methods
    getTotalSteps(processType) {
        const stepCounts = {
            'data_processing': 5,
            'audit_processing': 4,
            'blockchain_anchoring': 5,
            'report_generation': 3
        };
        return stepCounts[processType] || 3;
    }

    getProcessSteps(processType) {
        const steps = {
            'data_processing': [
                'Data Validation',
                'Schema Mapping',
                'Data Validation',
                'Report Generation',
                'Blockchain Anchoring'
            ],
            'audit_processing': [
                'Audit Creation',
                'Audit Processing',
                'Audit Completion',
                'Payment Processing'
            ],
            'blockchain_anchoring': [
                'Data Preparation',
                'Network Connection',
                'Transaction Creation',
                'Blockchain Submission',
                'Confirmation'
            ]
        };
        return steps[processType] || ['Step 1', 'Step 2', 'Step 3'];
    }

    getProgressSummary(progress) {
        return {
            processId: progress.processId,
            processType: progress.processType,
            status: progress.status,
            currentStep: progress.currentStep,
            totalSteps: progress.totalSteps,
            progressPercentage: Math.round((progress.currentStep / progress.totalSteps) * 100),
            elapsedTime: new Date() - progress.startTime,
            currentStepName: progress.steps[progress.currentStep - 1] || 'Unknown'
        };
    }

    // Emit methods
    emitToUser(userId, event, data) {
        const socket = this.connectedUsers.get(userId);
        if (socket) {
            socket.emit(event, data);
        }
    }

    emitToCompany(companyId, event, data) {
        this.io.to(`company_${companyId}`).emit(event, data);
    }

    emitToAuditors(event, data) {
        this.io.to('audit_updates').emit(event, data);
    }

    emitToAdmins(event, data) {
        this.io.to('payment_updates').emit(event, data);
    }

    // Broadcast methods for real-time updates
    broadcastDataProcessed(companyId, data) {
        this.emitToCompany(companyId, 'data_processed', {
            companyId,
            data,
            timestamp: new Date()
        });
    }

    broadcastAuditUpdate(auditId, status, data) {
        this.emitToAuditors('audit_updated', {
            auditId,
            status,
            data,
            timestamp: new Date()
        });
    }

    broadcastPaymentUpdate(paymentId, status, data) {
        this.emitToAdmins('payment_updated', {
            paymentId,
            status,
            data,
            timestamp: new Date()
        });
    }

    broadcastBlockchainUpdate(companyId, hash, status, data) {
        this.emitToCompany(companyId, 'blockchain_updated', {
            companyId,
            hash,
            status,
            data,
            timestamp: new Date()
        });
    }

    // Get current progress for a process
    getProgress(processId) {
        return this.progressTracking.get(processId);
    }

    // Get all active processes for a user
    getUserProcesses(userId) {
        const userProcesses = [];
        for (const [processId, progress] of this.progressTracking) {
            if (progress.userId === userId) {
                userProcesses.push(this.getProgressSummary(progress));
            }
        }
        return userProcesses;
    }
}

module.exports = WebSocketService;



