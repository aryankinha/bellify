const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const rateLimit = require('express-rate-limit');

// Rate limiter for register route (5 attempts per 15 min per IP)
const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    success: false,
    message: 'Too many registration attempts. Please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiter for verify-otp (10 attempts per 15 min per IP)
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    success: false,
    message: 'Too many verification attempts. Please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiter for login (10 attempts per 15 min per IP)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// POST /api/auth/register - Register new user (sends OTP)
router.post('/register', registerLimiter, validate.register, authController.register);

// POST /api/auth/verify-otp - Verify OTP and create user
router.post('/verify-otp', otpLimiter, validate.verifyOtp, authController.verifyOtp);

// POST /api/auth/resend-otp - Resend OTP for pending registration
router.post('/resend-otp', otpLimiter, validate.resendOtp, authController.resendOtp);

// POST /api/auth/login - Login with email/password
router.post('/login', loginLimiter, validate.login, authController.login);

// GET /api/auth/me - Get current user profile
router.get('/me', auth, authController.getMe);

module.exports = router;
