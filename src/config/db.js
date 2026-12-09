const mongoose = require('mongoose');
const dns = require('node:dns');

async function ConnectDB() {
    if (!process.env.MONGO_URI) throw new Error('MONGO_URI qiymatini sozlang.');
    if (process.env.MONGO_DNS_SERVERS) {
        dns.setServers(process.env.MONGO_DNS_SERVERS.split(',').map(server => server.trim()));
    }
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB ulandi.');
}

module.exports = ConnectDB;
