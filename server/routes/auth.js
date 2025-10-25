const express = require('express');
const { login, signup, getMe } = require('../controllers/authController');
const auth = require('../middleware/auth');

const router = express.Router();

router.post('/login', login);
router.post('/signup', signup);
router.get('/me', auth, getMe);

module.exports = router;