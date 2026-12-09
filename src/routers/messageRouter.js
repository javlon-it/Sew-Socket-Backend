const express = require('express');
const { getMessages } = require('../controller/messageController');
const { requireSession } = require('../auth/session');

const router = express.Router();
router.get('/:receiverId', requireSession, getMessages);

module.exports = router;
