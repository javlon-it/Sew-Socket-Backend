require('dotenv').config();
const express = require("express")
const cors = require("cors")
const http = require("http")
const { Server } = require("socket.io")
const ConnectDB = require("./config/db")
const app = express()

const PORT = process.env.PORT || 8000
ConnectDB()
app.use(cors({ origin: ['https://socket-frontend-eight.vercel.app', 'http://localhost:5173'] }))
app.use(express.json())

const { login } = require("./controller/userController")
app.post("/login", login)



const server = http.createServer(app)
const io = new Server(server, {
    cors: {
        origin: "*"
    }
})

const messageModel = require("./model/messageModel")


io.on("connection", (socket) => {
    const userId = socket.handshake.auth.userId

    if (!userId) {
        return socket.disconnect()
    }

    socket.join(userId)

    socket.on("message", async (req, res) => {
        const { senderId, receiverId, message } = req


        if (!receiverId || !message) {
            return res({ error: "user ID va xabar yoq" })
        }

        const newMessage = new messageModel({
            senderId,
            receiverId,
            message: message
        })

        await newMessage.save()

        socket.to(userId).to(receiverId).emit("message", newMessage)
        res({ message: "xabar yuborildi" })
    })
})

const userRouter = require("./routers/userRouter")

app.use("/user", userRouter)
app.use("/messages", require("./routers/messageRouter"))


server.listen(PORT, () => {
    console.log(`http://localhost:${PORT}`);
})
