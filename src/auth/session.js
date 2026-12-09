const jwt = require('jsonwebtoken');
const User = require('../model/userModel');

const sessionSeconds = 8 * 60 * 60;

function createSession(user) {
    const userId = String(user._id);
    const role = user.role || 'user';
    const issuedAt = Math.floor(Date.now() / 1000);
    const token = jwt.sign({ role, version: user.sessionVersion || null, iat: issuedAt }, process.env.JWT_SECRET, {
        subject: userId,
        algorithm: 'HS256',
        expiresIn: sessionSeconds,
    });
    return { userId, username: user.username, role, token, expiresAt: (issuedAt + sessionSeconds) * 1000 };
}

function verifySession(token) {
    try {
        const { sub, role, version, exp } = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
        if (typeof sub !== 'string' || !Number.isFinite(exp)) return null;
        return { userId: sub, role, version: version || null, expiresAt: exp * 1000 };
    } catch {
        return null;
    }
}

async function requireSession(req, res, next) {
    const token = req.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    const session = verifySession(token);
    if (!session) return res.status(401).json({ message: 'Hisobingizga kiring.' });
    try {
        const user = await User.findById(session.userId).select('role sessionVersion');
        if (!user || user.role !== session.role || (user.sessionVersion || null) !== session.version) {
            return res.status(401).json({ message: 'Qayta kiring.' });
        }
        req.session = session;
        next();
    } catch (error) {
        next(error);
    }
}

function requireAdmin(req, res, next) {
    if (req.session.role !== 'admin') {
        return res.status(403).json({ message: 'Bu amal uchun admin huquqi kerak.' });
    }
    next();
}

module.exports = { createSession, verifySession, requireSession, requireAdmin };
