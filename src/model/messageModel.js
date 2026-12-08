const mongoose = require("mongoose")

const messagModel = new mongoose.Schema({
    senderId: {
        type: String,
        required: true
    },
    receiverId: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required: true
    },

}, { timestamps: true })


module.exports = mongoose.model("message", messagModel)