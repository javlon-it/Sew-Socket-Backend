const User = require('../model/userModel');
const { hashPassword, verifyPassword } = require('../auth/password');
const { createSession } = require('../auth/session');
const { randomUUID } = require('node:crypto');

const duplicateName = 'Bu foydalanuvchi nomi band.';

function readCredentials(body) {
    const { username, password } = body || {};
    return {
        username: typeof username === 'string' ? username.trim() : '',
        password: typeof password === 'string' ? password : '',
    };
}

async function addAccount(req, res, formatResponse) {
    const { username, password } = readCredentials(req.body);
    if (!username || username.length > 50) {
        return res.status(400).json({ message: 'Foydalanuvchi nomi 1–50 belgidan iborat bo‘lsin.' });
    }
    if (password.length < 8 || password.length > 128) {
        return res.status(400).json({ message: 'Parol 8–128 belgidan iborat bo‘lsin.' });
    }

    try {
        if (await User.exists({ username })) {
            return res.status(409).json({ message: duplicateName });
        }
        const passwordHash = await hashPassword(password);
        const user = await User.create({ username, passwordHash, role: 'user', registeredAt: new Date() });
        return res.status(201).json(formatResponse(user));
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ message: duplicateName });
        return res.status(500).json({ message: 'Hisob yaratishda xato yuz berdi.' });
    }
}

function register(req, res) {
    return addAccount(req, res, createSession);
}

function createUser(req, res) {
    return addAccount(req, res, user => ({
        message: 'Foydalanuvchi yaratildi.',
        user: { _id: user._id, username: user.username },
    }));
}

async function getAllUsers(req, res) {
    try {
        const users = await User.find().select('username role');
        return res.json(users);
    } catch {
        return res.status(500).json({ message: 'Foydalanuvchilarni olib bo‘lmadi.' });
    }
}

async function login(req, res) {
    const { username, password } = readCredentials(req.body);
    if (!username || !password) {
        return res.status(400).json({ message: 'Login va parolni kiriting.' });
    }

    try {
        const users = await User.find({ username }).select('+password +passwordHash');
        for (const user of users) {
            if (user.passwordHash) {
                if (await verifyPassword(password, user.passwordHash)) return res.json(createSession(user));
            } else if (user.password === password) {
                const passwordHash = await hashPassword(password);
                await User.updateOne(
                    { _id: user._id, password: user.password },
                    { $set: { passwordHash }, $unset: { password: 1 } },
                );
                return res.json(createSession(user));
            }
        }
        return res.status(401).json({ message: 'Login yoki parol noto‘g‘ri.' });
    } catch {
        return res.status(500).json({ message: 'Kirishda xato yuz berdi.' });
    }
}

async function changePassword(req, res) {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' ||
        newPassword.length < 8 || newPassword.length > 128) {
        return res.status(400).json({ message: 'Joriy parolni kiriting. Yangi parol 8–128 belgidan iborat bo‘lsin.' });
    }

    try {
        const user = await User.findById(req.session.userId).select('+password +passwordHash role sessionVersion');
        if (!user) return res.status(401).json({ message: 'Qayta kiring.' });
        const valid = user.passwordHash
            ? await verifyPassword(currentPassword, user.passwordHash)
            : user.password === currentPassword;
        if (!valid) return res.status(401).json({ message: 'Joriy parol noto‘g‘ri.' });
        if (currentPassword === newPassword) {
            return res.status(400).json({ message: 'Yangi parol joriy paroldan farq qilishi kerak.' });
        }

        const passwordHash = await hashPassword(newPassword);
        const sessionVersion = randomUUID();
        const match = user.passwordHash ? { passwordHash: user.passwordHash } : { password: user.password };
        const result = await User.updateOne(
            { _id: user._id, ...match },
            { $set: { passwordHash, sessionVersion }, $unset: { password: 1 } },
        );
        if (!result.modifiedCount) return res.status(409).json({ message: 'Parol o‘zgargan. Qayta kiring.' });
        user.sessionVersion = sessionVersion;
        req.app.get('io').in(String(user._id)).disconnectSockets(true);
        return res.json(createSession(user));
    } catch {
        return res.status(500).json({ message: 'Parolni o‘zgartirib bo‘lmadi.' });
    }
}

module.exports = { register, createUser, getAllUsers, login, changePassword };
