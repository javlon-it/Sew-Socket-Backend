require('dotenv').config();

const express = require('express');
const cors = require('cors');
const http = require('node:http');
const { Server } = require('socket.io');
const ConnectDB = require('./config/db');
const User = require('./model/userModel');
const Message = require('./model/messageModel');
const { login, register } = require('./controller/userController');
const { verifySession } = require('./auth/session');

const port = Number(process.env.PORT || 8000);
const origins = (process.env.CLIENT_ORIGINS || 'https://socket-frontend-eight.vercel.app,http://localhost:5173,http://127.0.0.1:5173')
    .split(',').map(origin => origin.trim());
const corsOptions = { origin: origins };
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: corsOptions });
app.set('io', io);

app.use(cors(corsOptions));
app.use(express.json());
app.post('/login', login);
app.post('/register', register);
app.use('/user', require('./routers/userRouter'));
app.use('/messages', require('./routers/messageRouter'));

io.use(async (socket, next) => {
    const session = verifySession(socket.handshake.auth.token);
    if (!session) return next(new Error('Hisobingizga kiring.'));
    try {
        const user = await User.findById(session.userId).select('role sessionVersion');
        if (!user || user.role !== session.role || (user.sessionVersion || null) !== session.version) {
            return next(new Error('Qayta kiring.'));
        }
        socket.data.userId = session.userId;
        socket.data.expiresAt = session.expiresAt;
        next();
    } catch {
        next(new Error('Ulanib bo‘lmadi.'));
    }
});

io.on('connection', socket => {
    const { userId, expiresAt } = socket.data;
    socket.join(userId);
    const expiration = setTimeout(() => socket.disconnect(), expiresAt - Date.now());
    socket.once('disconnect', () => clearTimeout(expiration));

    socket.on('message', async (payload, acknowledge) => {
        const reply = typeof acknowledge === 'function' ? acknowledge : () => {};
        const { receiverId, message } = payload || {};
        if (typeof receiverId !== 'string' || !receiverId || typeof message !== 'string' || !message.trim()) {
            return reply({ error: 'Foydalanuvchi va xabarni kiriting.' });
        }

        try {
            const saved = await Message.create({ senderId: userId, receiverId, message: message.trim() });
            io.to(userId).to(receiverId).emit('message', saved);
            reply({ data: saved });
        } catch {
            reply({ error: 'Xabarni saqlab bo‘lmadi.' });
        }
    });
});

async function start() {
    if (!process.env.JWT_SECRET?.trim()) throw new Error('JWT_SECRET qiymatini sozlang.');
    await ConnectDB();
    await User.init();
    if (process.env.ADMIN_BOOTSTRAP_NAME && process.env.ADMIN_BOOTSTRAP_PASSWORD_HASH) {
        const username = process.env.ADMIN_BOOTSTRAP_NAME;
        if (!await User.exists({ username })) {
            await User.create({
                username,
                passwordHash: process.env.ADMIN_BOOTSTRAP_PASSWORD_HASH,
                role: 'admin',
                registeredAt: new Date(),
            });
            console.log('Dastlabki admin hisobi yaratildi.');
        }
    }
    server.listen(port, process.env.HOST, () => console.log(`http://localhost:${port}`));
}

start().catch(error => {
    console.error(error.message);
    process.exit(1);
});
