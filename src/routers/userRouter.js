const express = require('express');
const { createUser, getAllUsers, changePassword } = require('../controller/userController');
const { requireSession, requireAdmin } = require('../auth/session');

const router = express.Router();
router.post('/create', requireSession, requireAdmin, createUser);
router.get('/all', requireSession, getAllUsers);
router.post('/change-password', requireSession, requireAdmin, changePassword);

module.exports = router;
