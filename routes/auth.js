const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const User = require('../models/User');
const crypto = require('crypto');

// Configure multer for file upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/student_ids')
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname))
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Only .jpg, .jpeg, .png and .pdf files are allowed!'));
  }
});

// Register new user
router.post('/register', upload.single('studentId'), async (req, res) => {
  try {
    const { firstName, lastName, email, phone, password } = req.body;
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    // Create new user
    const user = new User({
      firstName,
      lastName,
      email,
      phone: '+63' + phone,
      password,
      studentIdUrl: `/uploads/student_ids/${req.file.filename}`
    });

    await user.save();

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id },
      'your_jwt_secret_key_here',
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        status: user.status
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Error registering user' });
  }
});

// Login user
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log('Login attempt for:', email);

    const user = await User.findOne({ email });
    if (!user) {
      console.log('User not found:', email);
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      console.log('Invalid password for:', email);
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { userId: user._id },
      'your_jwt_secret_key_here',
      { expiresIn: '24h' }
    );

    console.log('Login successful for:', email, 'Role:', user.role);

    // For admin users, always return success
    if (user.role === 'admin') {
      return res.json({
        message: 'Login successful',
        token,
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
          isVerified: true,
          status: user.status
        }
      });
    }

    // For regular users, check verification status
    if (!user.isVerified) {
      return res.json({
        message: 'Login successful',
        token,
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
          isVerified: false,
          status: user.status
        },
        pendingVerification: true
      });
    }

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        isVerified: true,
        status: user.status
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Step 1: Request password reset (send code)
router.post('/forgot-password-request', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: 'Email is required' });

  const user = await User.findOne({ email });
  if (!user) {
    // Always respond with success for security
    return res.json({ message: 'If this email exists, a verification code has been sent.' });
  }

  // Generate a 6-digit code
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  user.resetPasswordCode = code;
  user.resetPasswordCodeExpires = Date.now() + 15 * 60 * 1000; // 15 minutes
  await user.save();

  // TODO: Send code via email (for demo, return code in response)
  // sendEmail(user.email, `Your password reset code is: ${code}`);

  res.json({ message: 'Verification code sent to your email.', code }); // Remove code in production!
});

// Step 2: Verify code
router.post('/forgot-password-verify', async (req, res) => {
  const { email, code } = req.body;
  if (!email || !code) return res.status(400).json({ message: 'Email and code are required' });

  const user = await User.findOne({ email, resetPasswordCode: code, resetPasswordCodeExpires: { $gt: Date.now() } });
  if (!user) {
    return res.status(400).json({ message: 'Invalid or expired code' });
  }
  res.json({ message: 'Code verified. You may now reset your password.' });
});

// Simple forgot password: check email, then allow password reset
router.post('/forgot-password-check', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: 'Email is required' });
  const user = await User.findOne({ email });
  if (!user) {
    return res.status(404).json({ message: 'Email not found' });
  }
  res.json({ message: 'Email found. You may reset your password.' });
});

// Reset password
router.post('/forgot-password-reset', async (req, res) => {
  const { email, password, password2 } = req.body;
  if (!email || !password || !password2) {
    return res.status(400).json({ message: 'All fields are required' });
  }
  if (password !== password2) {
    return res.status(400).json({ message: 'Passwords do not match' });
  }
  const user = await User.findOne({ email });
  if (!user) {
    return res.status(404).json({ message: 'Email not found' });
  }
  user.password = password;
  await user.save();
  res.json({ message: 'Password has been reset successfully' });
});

module.exports = router; 