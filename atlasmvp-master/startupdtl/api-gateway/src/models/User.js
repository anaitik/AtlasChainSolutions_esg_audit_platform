const bcrypt = require('bcryptjs');

/**
 * In-memory user storage (in production, use a proper database)
 */
let users = [{
    id: 1,
    email: process.env.ADMIN_EMAIL || 'admin@esgplatform.com',
    password: process.env.ADMIN_PASSWORD || 'admin123',
    role: 'admin',
    companyId: null,
    createdAt: new Date(),
    updatedAt: new Date()
}];

// Hash the admin password
if (users[0].password === process.env.ADMIN_PASSWORD || users[0].password === 'admin123') {
    users[0].password = bcrypt.hashSync(users[0].password, 10);
}

class User {
    constructor(data) {
        this.id = data.id;
        this.email = data.email;
        this.password = data.password;
        this.role = data.role;
        this.companyId = data.companyId;
        this.createdAt = data.createdAt;
        this.updatedAt = data.updatedAt;
    }

    /**
     * Find user by ID
     */
    static async findById(id) {
        const user = users.find(u => u.id === parseInt(id));
        return user ? new User(user) : null;
    }

    /**
     * Find user by email
     */
    static async findByEmail(email) {
        const user = users.find(u => u.email === email);
        return user ? new User(user) : null;
    }

    /**
     * Create new user
     */
    static async create(userData) {
        const id = Math.max(...users.map(u => u.id), 0) + 1;
        const hashedPassword = bcrypt.hashSync(userData.password, 10);

        const newUser = {
            id,
            email: userData.email,
            password: hashedPassword,
            role: userData.role || 'supplier',
            companyId: userData.companyId || null,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        users.push(newUser);
        return new User(newUser);
    }

    /**
     * Update user
     */
    async update(updateData) {
        const userIndex = users.findIndex(u => u.id === this.id);
        if (userIndex === -1) return null;

        const updatedUser = {
            ...users[userIndex],
            ...updateData,
            updatedAt: new Date()
        };

        if (updateData.password) {
            updatedUser.password = bcrypt.hashSync(updateData.password, 10);
        }

        users[userIndex] = updatedUser;
        return new User(updatedUser);
    }

    /**
     * Delete user
     */
    async delete() {
        const userIndex = users.findIndex(u => u.id === this.id);
        if (userIndex === -1) return false;

        users.splice(userIndex, 1);
        return true;
    }

    /**
     * Get all users (admin only)
     */
    static async findAll() {
        return users.map(user => new User(user));
    }

    /**
     * Compare password
     */
    async comparePassword(password) {
        return bcrypt.compareSync(password, this.password);
    }

    /**
     * Get user without password
     */
    toJSON() {
        const { password, ...userWithoutPassword } = this;
        return userWithoutPassword;
    }
}

module.exports = { User };