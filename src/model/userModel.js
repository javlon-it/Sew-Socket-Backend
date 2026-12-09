const mongoose = require('mongoose');

const userModel = new mongoose.Schema({
    username: { type: String, required: true },
    password: { type: String, select: false },
    passwordHash: { type: String, select: false },
    registeredAt: Date,
    sessionVersion: String,
    role: { type: String, default: 'user' },
});

// Keep historical accounts readable if duplicate names already exist.
userModel.index({ username: 1 }, {
    unique: true,
    partialFilterExpression: { registeredAt: { $exists: true } },
});

module.exports = mongoose.model('usersList', userModel);
