const mongsoose = require("mongoose")
const dns = require("dns")

// ISP DNS (nano.uz) Node.js dan SRV so'rovlarini bloklayapti — Google DNS ga o'tamiz
dns.setServers(["8.8.8.8", "8.8.4.4"])

const ConnectDB = async () => {
    try {
        await mongsoose.connect(process.env.MONGO_URI)
        console.log(`MongoDb connect`);
    } catch (error) {
        console.log(error);
        process.exit(1)
    }
}

module.exports = ConnectDB