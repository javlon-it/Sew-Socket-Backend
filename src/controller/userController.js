const userModel = require("../model/userModel")

const createUser = async (req, res) => {
    try {
        const { username, password } = req.body
        if (!username || !password) {
            return res.status(400).json({ message: "Hamma ma'lumotlarni to'ldiring" })
        }

        const name = username.trim()
        if (await userModel.findOne({ username: name })) {
            return res.status(400).json({ message: "Bu foydalanuvchi mavjud" })
        }

        const user = new userModel({ username: name, password })
        await user.save()
        res.status(201).json({
            message: "User yaratildi",
            user: { _id: user._id, username: user.username }
        })
    } catch (error) {
        res.status(500).json({ message: "User yaratishda xato" })
    }
}

const getAllUsers = async (req, res) => {
    try {
        const users = await userModel.find().select("username role")
        res.status(200).json(users)
    } catch (error) {
        res.status(500).json({ message: "Foydalanuvchilarni olib bo'lmadi" })
    }
}

const login = async (req, res) => {
    try {
        const { username, password } = req.body
        if (!username || !password) {
            return res.status(400).json({ message: "Login va parolni kiriting" })
        }

        const user = await userModel.findOne({ username: username.trim(), password })
        if (!user) {
            return res.status(404).json({ message: "Login yoki parol noto'g'ri" })
        }

        res.status(200).json({
            userId: user._id,
            username: user.username,
            role: user.role || "user"
        })
    } catch (error) {
        res.status(500).json({ message: "Kirishda xato yuz berdi" })
    }
}

module.exports = { createUser, getAllUsers, login }
