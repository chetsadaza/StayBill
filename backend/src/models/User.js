const mongoose = require('mongoose');
const crypto = require('crypto');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'กรุณาระบุชื่อ'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'กรุณาระบุอีเมล'],
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: [true, 'กรุณาระบุรหัสผ่าน'],
    select: false
  },
  role: {
    type: String,
    enum: ['admin'],
    default: 'admin'
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Pre-save hook to hash password natively using scrypt
userSchema.pre('save', function(next) {
  if (!this.isModified('password')) {
    return next();
  }
  try {
    const salt = crypto.randomBytes(16).toString('hex');
    const hashedBuffer = crypto.scryptSync(this.password, salt, 64);
    this.password = `${salt}:${hashedBuffer.toString('hex')}`;
    next();
  } catch (err) {
    next(err);
  }
});

// Ensure password hash is never serialized to JSON
userSchema.set('toJSON', {
  transform: function(_doc, ret) {
    delete ret.password;
    return ret;
  }
});

// Method to verify password using constant-time comparison
userSchema.methods.matchPassword = function(enteredPassword) {
  try {
    if (!this.password) return false;
    const parts = this.password.split(':');
    if (parts.length !== 2) return false;
    const [salt, key] = parts;
    const keyBuffer = Buffer.from(key, 'hex');
    const hashedBuffer = crypto.scryptSync(enteredPassword, salt, 64);
    if (keyBuffer.length !== hashedBuffer.length) return false;
    return crypto.timingSafeEqual(keyBuffer, hashedBuffer);
  } catch (err) {
    console.error('Password match error:', err);
    return false;
  }
};

module.exports = mongoose.model('User', userSchema);
