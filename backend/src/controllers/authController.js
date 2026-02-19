const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const TempUser = require('../models/TempUser');
const config = require('../config');
const { sendOtpEmail } = require('../utils/emailService');

/**
 * Generate a cryptographically secure 6-digit OTP
 */
const generateOtp = () => {
  return crypto.randomInt(100000, 999999).toString();
};

const authController = {
  /**
   * POST /api/auth/register
   * Validate input → save to TempUser → send OTP via Brevo
   */
  register: async (req, res, next) => {
    try {
      const { name, email, password } = req.body;
      const normalizedEmail = email.toLowerCase().trim();

      // Check if email already exists in User collection
      const existingUser = await User.findOne({ email: normalizedEmail });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'An account with this email already exists',
        });
      }

      // Check if a pending registration already exists
      const existingTemp = await TempUser.findOne({ email: normalizedEmail });
      if (existingTemp) {
        // Delete old pending registration so user can re-register
        await TempUser.deleteOne({ email: normalizedEmail });
      }

      // Generate OTP
      const otp = generateOtp();
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      // Create TempUser (password is hashed by pre-save hook)
      await TempUser.create({
        name: name.trim(),
        email: normalizedEmail,
        passwordHash: password, // Will be hashed by TempUser pre-save hook
        otp,
        otpExpires,
      });

      // Send OTP email via Brevo
      await sendOtpEmail(normalizedEmail, name.trim(), otp);

      res.status(201).json({
        success: true,
        message: 'Verification code sent to your email',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/auth/verify-otp
   * Verify OTP → MongoDB transaction → move TempUser to User → issue JWT
   */
  verifyOtp: async (req, res, next) => {
    const session = await mongoose.startSession();

    try {
      const { email, otp } = req.body;
      const normalizedEmail = email.toLowerCase().trim();

      // Find pending registration
      const tempUser = await TempUser.findOne({ email: normalizedEmail });
      if (!tempUser) {
        return res.status(400).json({
          success: false,
          message: 'No pending registration found. Please register again.',
        });
      }

      // Validate OTP
      if (tempUser.otp !== otp) {
        return res.status(400).json({
          success: false,
          message: 'Invalid verification code',
        });
      }

      // Check OTP expiration
      if (new Date() > tempUser.otpExpires) {
        return res.status(400).json({
          success: false,
          message: 'Verification code has expired. Please register again.',
        });
      }

      // ── Start MongoDB Transaction ──
      session.startTransaction();

      // Create verified User (password is already hashed from TempUser)
      const [user] = await User.create(
        [
          {
            name: tempUser.name,
            email: tempUser.email,
            passwordHash: tempUser.passwordHash,
          },
        ],
        { session }
      );

      // Delete TempUser
      await TempUser.deleteOne({ _id: tempUser._id }, { session });

      // Commit transaction
      await session.commitTransaction();

      // Generate JWT
      const token = jwt.sign(
        { userId: user._id },
        config.jwt.secret,
        { expiresIn: config.jwt.expiresIn }
      );

      res.status(201).json({
        success: true,
        message: 'Account verified successfully',
        data: {
          token,
          user: {
            id: user._id,
            name: user.name,
            email: user.email,
          },
        },
      });
    } catch (error) {
      // Abort transaction on any failure
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      next(error);
    } finally {
      session.endSession();
    }
  },

  /**
   * POST /api/auth/resend-otp
   * Regenerate OTP for an existing TempUser and resend email
   */
  resendOtp: async (req, res, next) => {
    try {
      const { email } = req.body;
      const normalizedEmail = email.toLowerCase().trim();

      // Find pending registration
      const tempUser = await TempUser.findOne({ email: normalizedEmail });
      if (!tempUser) {
        return res.status(400).json({
          success: false,
          message: 'No pending registration found. Please register again.',
        });
      }

      // Generate new OTP
      const otp = generateOtp();
      tempUser.otp = otp;
      tempUser.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
      await tempUser.save();

      // Resend via Brevo
      await sendOtpEmail(normalizedEmail, tempUser.name, otp);

      res.json({
        success: true,
        message: 'A new verification code has been sent to your email',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/auth/login
   * Validate credentials against User collection → issue JWT
   */
  login: async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const normalizedEmail = email.toLowerCase().trim();

      // Find user in verified User collection only
      const user = await User.findOne({ email: normalizedEmail });
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password',
        });
      }

      // Compare password
      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password',
        });
      }

      // Generate JWT
      const token = jwt.sign(
        { userId: user._id },
        config.jwt.secret,
        { expiresIn: config.jwt.expiresIn }
      );

      res.json({
        success: true,
        message: 'Login successful',
        data: {
          token,
          user: {
            id: user._id,
            name: user.name,
            email: user.email,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/auth/me
   * Get current authenticated user
   */
  getMe: async (req, res, next) => {
    try {
      const user = await User.findById(req.userId)
        .select('name email')
        .lean();

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      res.json({
        success: true,
        data: {
          id: user._id,
          name: user.name,
          email: user.email,
        },
      });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = authController;
