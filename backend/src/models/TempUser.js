const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const tempUserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [50, 'Name cannot exceed 50 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
  },
  passwordHash: {
    type: String,
    required: [true, 'Password is required'],
  },
  otp: {
    type: String,
    required: [true, 'OTP is required'],
  },
  otpExpires: {
    type: Date,
    required: [true, 'OTP expiry is required'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 15 * 60 * 1000), // 15 minutes from now
  },
});

// TTL index — MongoDB auto-deletes documents after expiresAt
tempUserSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Hash password before saving
tempUserSchema.pre('save', async function (next) {
  if (!this.isModified('passwordHash')) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
    next();
  } catch (error) {
    next(error);
  }
});

module.exports = mongoose.model('TempUser', tempUserSchema);
