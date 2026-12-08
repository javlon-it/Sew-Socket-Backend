const messageModel = require("../model/messageModel")

const getMessages = async (req, res) => {
    try {
        const { receiverId } = req.params
        const { userId } = req.query
        if (!userId) return res.status(400).json({ message: "userId kiriting" })

        const messages = await messageModel.find({
            $or: [
                { senderId: userId, receiverId },
                { senderId: receiverId, receiverId: userId }
            ]
        })
        res.status(200).json(messages)
    } catch (error) {
        res.status(500).json({ message: "Xabarlarni olishda xato" })
    }
}

module.exports = { getMessages }
