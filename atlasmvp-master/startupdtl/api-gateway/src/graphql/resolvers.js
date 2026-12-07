const { User } = require('../models/User');
const { generateToken, generateRefreshToken, verifyRefreshToken } = require('../middleware/auth');
const {
    schemaMapperService,
    dataValidatorService,
    hashAnchorService,
    reportingEngineService
} = require('../services/serviceClients');

const resolvers = {
    // Root Query resolvers
    Query: {
        // User queries
        me: async(parent, args, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            const user = await User.findById(context.user.id);
            if (!user) {
                throw new Error('User not found');
            }
            return user.toJSON();
        },

        users: async(parent, args, context) => {
            if (!context.user || context.user.role !== 'admin') {
                throw new Error('Admin access required');
            }
            const users = await User.findAll();
            return users.map(user => user.toJSON());
        },

        // Schema Mapper queries
        getSchema: async(parent, { schemaType }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            return await schemaMapperService.getSchema(schemaType);
        },

        // Hash Anchor queries
        getAnchoredRecord: async(parent, { hash }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            return await hashAnchorService.getAnchoredRecord(hash);
        },

        getAnchoredRecordsByCompany: async(parent, { companyId }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            const result = await hashAnchorService.getAnchoredRecordsByCompany(companyId);
            return result.records || [];
        },

        // Reporting Engine queries
        companies: async(parent, { skip, limit }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            return await reportingEngineService.getCompanies(skip, limit);
        },

        company: async(parent, { id }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            return await reportingEngineService.getCompany(id);
        },

        esgData: async(parent, { companyId, reportingPeriod, skip, limit }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            return await reportingEngineService.getESGData(companyId, reportingPeriod, skip, limit);
        },

        esgDataById: async(parent, { id }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            return await reportingEngineService.getESGDataById(id);
        },

        reports: async(parent, { companyId, templateType, fileFormat, skip, limit }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            return await reportingEngineService.getReports(companyId, templateType, fileFormat, skip, limit);
        },

        report: async(parent, { id }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            return await reportingEngineService.getReport(id);
        },

        getProcessedESGData: async(parent, { companyId, reportingPeriod, templateType }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            return await reportingEngineService.getProcessedESGData(companyId, reportingPeriod, templateType);
        },

        getESGTrends: async(parent, { companyId, periods }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            return await reportingEngineService.getESGTrends(companyId, periods);
        },

        getVersionHistory: async(parent, { companyId, templateType }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            return await reportingEngineService.getVersionHistory(companyId, templateType);
        },

        getLatestVersion: async(parent, { companyId, templateType }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            return await reportingEngineService.getLatestVersion(companyId, templateType);
        },

        getNextVersion: async(parent, { companyId, templateType }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            return await reportingEngineService.getNextVersion(companyId, templateType);
        },

        getVersionStatistics: async(parent, { companyId }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            return await reportingEngineService.getVersionStatistics(companyId);
        }
    },

    // Root Mutation resolvers
    Mutation: {
        // Authentication mutations
        login: async(parent, { input }, context) => {
            const { email, password } = input;

            const user = await User.findByEmail(email);
            if (!user) {
                throw new Error('Invalid email or password');
            }

            const isPasswordValid = await user.comparePassword(password);
            if (!isPasswordValid) {
                throw new Error('Invalid email or password');
            }

            const tokenPayload = {
                userId: user.id,
                email: user.email,
                role: user.role,
                companyId: user.companyId
            };

            const accessToken = generateToken(tokenPayload);
            const refreshToken = generateRefreshToken(tokenPayload);

            return {
                message: 'Login successful',
                user: user.toJSON(),
                accessToken,
                refreshToken,
                expiresIn: process.env.JWT_EXPIRES_IN || '24h'
            };
        },

        register: async(parent, { input }, context) => {
            // Check if user is admin (in a real app, you'd check context.user)
            const { email, password, role, companyId } = input;

            const existingUser = await User.findByEmail(email);
            if (existingUser) {
                throw new Error('A user with this email already exists');
            }

            const newUser = await User.create({
                email,
                password,
                role,
                companyId
            });

            return newUser.toJSON();
        },

        refreshToken: async(parent, { input }, context) => {
            const { refreshToken } = input;

            const decoded = verifyRefreshToken(refreshToken);
            const user = await User.findById(decoded.userId);
            if (!user) {
                throw new Error('User not found');
            }

            const tokenPayload = {
                userId: user.id,
                email: user.email,
                role: user.role,
                companyId: user.companyId
            };

            const newAccessToken = generateToken(tokenPayload);

            return {
                message: 'Token refreshed successfully',
                accessToken: newAccessToken,
                expiresIn: process.env.JWT_EXPIRES_IN || '24h'
            };
        },

        // Schema Mapper mutations
        mapData: async(parent, { input }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            const { data, mappingRules, format } = input;
            return await schemaMapperService.mapData(data, mappingRules, format);
        },

        validateData: async(parent, { input }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            const { record } = input;
            return await dataValidatorService.validateRecord(record);
        },

        validateBatch: async(parent, { input }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            const { records } = input;
            return await dataValidatorService.validateBatch(records);
        },

        // Hash Anchor mutations
        anchorESGRecord: async(parent, { input }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            const { recordId, companyId, data } = input;
            return await hashAnchorService.anchorESGRecord(recordId, companyId, data);
        },

        // Reporting Engine mutations
        createCompany: async(parent, { input }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            return await reportingEngineService.createCompany(input);
        },

        createESGData: async(parent, { input }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            return await reportingEngineService.createESGData(input);
        },

        generateReport: async(parent, { input }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            return await reportingEngineService.generateReport(input);
        },

        deleteReport: async(parent, { id }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            await reportingEngineService.deleteReport(id);
            return true;
        },

        cleanupOldVersions: async(parent, { companyId, keepVersions }, context) => {
            if (!context.user) {
                throw new Error('Authentication required');
            }
            return await reportingEngineService.cleanupOldVersions(companyId, keepVersions);
        }
    }
};

module.exports = { resolvers };