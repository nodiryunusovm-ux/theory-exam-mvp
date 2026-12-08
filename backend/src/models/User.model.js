import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name must be at most 60 characters'],
    },
    // Email and password are optional only for accounts created through
    // Telegram. Sparse unique index: accounts without an email (field left
    // out — never stored as null) don't collide with each other.
    email: {
      type: String,
      required: [function requireEmail() { return !this.telegramId; }, 'Email is required'],
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [function requirePassword() { return !this.telegramId; }, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false, // never returned by default on queries
    },
    // "Log in with Telegram": the Telegram user id (string — ids can exceed
    // what some clients handle as numbers), plus profile bits for display.
    telegramId: {
      type: String,
      unique: true,
      sparse: true,
    },
    telegramUsername: {
      type: String,
      default: null,
    },
    avatarUrl: {
      type: String,
      default: null,
    },
    // The bot may write to this user (they pressed Start or allowed it in the
    // Mini App). Off after /stop or when they block the bot.
    telegramCanMessage: {
      type: Boolean,
      default: false,
    },
    // Language of the user's Telegram app ('uz' | 'ru'), for bot messages.
    telegramLang: {
      type: String,
      enum: ['uz', 'ru', null],
      default: null,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    subscription: {
      type: String,
      enum: ['free', 'premium'],
      default: 'free',
    },
    // Referral system
    referralCode: {
      type: String,
      unique: true,
      sparse: true, // generated on first request, not at registration
      index: true,
    },
    referredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    referralCount: {
      type: Number,
      default: 0, // how many friends completed their first test
    },
    referralDaysEarned: {
      type: Number,
      default: 0, // total Premium days earned through referrals
    },
    // Password reset — store only a HASH of the token, never the raw
    // value (same principle as password hashing: a leaked DB should
    // not let an attacker reset accounts).
    resetPasswordTokenHash: {
      type: String,
      default: null,
      select: false,
    },
    resetPasswordExpires: {
      type: Date,
      default: null,
      select: false,
    },
    // Payment & subscription details
    subscriptionExpiresAt: {
      type: Date,
      default: null, // null = no active subscription
    },
    dailyTestCount: {
      type: Number,
      default: 0, // resets daily for free users
    },
    dailyTestDate: {
      type: Date,
      default: null, // date of last test count reset
    },
    xp: {
      type: Number,
      default: 0,
      min: 0,
    },
    level: {
      type: Number,
      default: 1,
      min: 1,
    },
    streak: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true, // adds createdAt, updatedAt
  }
);

// Hash password before saving — only runs if password was modified,
// so updating other fields (e.g. xp) never re-hashes an already-hashed value.
userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Instance method to compare a plaintext password against the stored hash.
userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  // Telegram-only accounts have no password: never a match.
  if (!this.password || typeof candidatePassword !== 'string') return false;
  return bcrypt.compare(candidatePassword, this.password);
};


// Strip sensitive/internal fields whenever a user doc is serialized to JSON.
userSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject();
  delete obj.password;
  delete obj.__v;
  return obj;
};

export const User = mongoose.model('User', userSchema);
