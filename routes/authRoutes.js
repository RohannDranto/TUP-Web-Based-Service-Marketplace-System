// tup-web-based-service-marketplace/routes/authRoutes.js
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const authMiddleware = require('../middleware/auth'); // Use your existing global auth middleware

// --- Multer Configuration for Student ID Upload ---
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/student_ids');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname.replace(/\s+/g, '_'));
  }
});

const allowedFileTypes = /jpeg|jpg|png|pdf/;
const fileFilter = (req, file, cb) => {
    const extname = allowedFileTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedFileTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Only .jpg, .jpeg, .png, and .pdf files are allowed for student ID!'));
};

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: fileFilter
});

// --- Helper to build user payload for responses ---
const buildUserPayload = (user) => {
    if (!user) return null;
    console.log('Building user payload. isAdmin value:', user.isAdmin); // Debug log
    return {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
        isVerified: user.isVerified,
        isAdmin: user.isAdmin, // Make sure this field comes through
        profilePictureUrl: user.profilePictureUrl,
        description: user.description,
        skills: user.skills,
        course: user.course,
        buyerCategory: user.buyerCategory,
        taskerType: user.taskerType,
        tagline: user.tagline,
        overallRating: user.overallRating,
        totalReviews: user.totalReviews,
        ordersCompleted: user.ordersCompleted,
        isOnline: user.isOnline,
        lastActiveAt: user.lastActiveAt,
        studentIdUrl: user.studentIdUrl // Might be useful for admin or profile view
    };
};


// POST /api/auth/register - Register new user
router.post('/register', upload.single('studentId'), async (req, res, next) => {
  try {
    const { firstName, lastName, email, phone, password } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ message: 'Student ID is required for registration.' });
    }
    // Basic validation (more can be added)
    if (!firstName || !lastName || !email || !phone || !password) {
        return res.status(400).json({ message: 'All fields are required.' });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered.' });
    }

    const user = new User({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.startsWith('+63') ? phone.trim() : '+63' + phone.trim().replace(/^0+/, ''),
      password, // Hashing is handled by pre-save hook in User model
      studentIdUrl: `/uploads/student_ids/${req.file.filename}`,
      // Defaults from schema: role 'none', status 'incomplete-profile', isOnline false, lastActiveAt now
    });
    await user.save();

    if (!process.env.JWT_SECRET) {
        console.error("CRITICAL: JWT_SECRET is not defined for /register token signing!");
        return res.status(500).json({ message: 'Server configuration error. Please contact support.' });
    }
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET, // USE ENVIRONMENT VARIABLE
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'User registered successfully. Please complete your profile.',
      token,
      user: buildUserPayload(user)
    });
  } catch (error) {
    console.error('Registration error:', error);
    if (req.file && req.file.path) { // If file was uploaded but DB save failed, attempt to delete
        try { await fs.unlink(req.file.path); } catch (e) { console.error("Error cleaning up student ID file after failed registration:", e);}
    }
    if (error.code === 11000) { // Duplicate key error (likely email)
        return res.status(409).json({ message: 'Email address already in use.' });
    }
    if (error instanceof multer.MulterError) {
        return res.status(400).json({ message: `File upload error: ${error.message}` });
    }
    next(error); // Pass to global error handler
  }
});

// POST /api/auth/login - Login user
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required.' });
    }
    console.log('Login attempt for:', email);

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    console.log('Found user:', user ? user.email : 'not found');

    if (!user) {
      console.log('No user found with email:', email);
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    // Check password using the User model's comparePassword method
    if (!(await user.comparePassword(password))) {
      console.log('Invalid password for user:', email);
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    // For admin users
    if (user.role === 'admin') {
      console.log('Admin login attempt:', {
        email: user.email,
        role: user.role,
        isAdmin: user.isAdmin,
        status: user.status
      });
      
      if (user.isAdmin !== true) {
        console.log('User has admin role but isAdmin flag is not true');
        return res.status(403).json({ message: 'Invalid admin credentials.' });
      }
      console.log('Admin login successful:', email);
    } else {
      // For non-admin users with a selected role (past role selection)
      if (user.role && user.role !== 'none') {
        // Require verification for all non-admin users
        if (!user.isVerified) {
          console.log('Unverified user attempted login:', email);
          return res.status(403).json({ message: 'Your account is pending admin verification. Please wait for approval.' });
        }
      }
      // Users without a role can still log in to complete role selection
    }

    // Update user's online status upon successful login
    user.isOnline = true;
    user.lastActiveAt = new Date();
    await user.save(); 

    if (!process.env.JWT_SECRET) {
        console.error("CRITICAL: JWT_SECRET is not defined for /login token signing!");
        return res.status(500).json({ message: 'Server configuration error. Please contact support.' });
    }
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET, // USE ENVIRONMENT VARIABLE
      { expiresIn: '24h' }
    );

    console.log('Login successful for:', email, 'Role:', user.role, 'Status:', user.status);
    res.json({
      message: 'Login successful',
      token,
      user: buildUserPayload(user)
    });
  } catch (error) {
    console.error('Login error:', error);
    next(error);
  }
});

// POST /api/auth/logout - Logout User
router.post('/logout', authMiddleware, async (req, res, next) => {
    try {
        // req.user is populated by authMiddleware
        const user = await User.findById(req.user._id); // Fetch to ensure working with full document
        if (user) {
            user.isOnline = false;
            user.lastActiveAt = new Date(); // Update last active to now (logout time)
            await user.save();
            console.log(`User ${user.email} logged out and marked offline.`);
        }
        // Frontend will clear its local token and user data
        res.json({ message: 'Logged out successfully.' });
    } catch (error) {
        console.error("Error during logout:", error);
        next(error);
    }
});

// GET /api/auth/me - Get current authenticated user's profile
router.get('/me', authMiddleware, async (req, res, next) => {
  try {
    // req.user is populated by authMiddleware and should be the full user document
    // If authMiddleware was changed to return only ID, then fetch again:
    // const userProfile = await User.findById(req.user._id).select('-password');
    // But assuming authMiddleware populates req.user fully:
    const userProfile = req.user; 

    if (!userProfile) {
      // This case should ideally be caught by authMiddleware if user doesn't exist
      return res.status(404).json({ message: 'User not found for current token.' });
    }
    // Frontend tasker-dashboard.js expects user object directly, not nested.
    // However, for consistency, many APIs return { user: ... }.
    // Let's return it directly as the /profile route does.
    res.json(buildUserPayload(userProfile)); 
  } catch (error) {
    console.error('Error in GET /api/auth/me:', error);
    next(error);
  }
});


// --- FORGOT PASSWORD ROUTES ---
// (Your existing forgot password routes are generally okay, just ensure error handling)
router.post('/forgot-password-check', async (req, res, next) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: 'Email is required' });
  try {
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(404).json({ message: 'Email not found' });
    }
    res.json({ message: 'Email found. You may reset your password.' });
  } catch (error) { next(error); }
});

router.post('/forgot-password-reset', async (req, res, next) => {
  const { email, password, password2 } = req.body;
  if (!email || !password || !password2) {
    return res.status(400).json({ message: 'All fields are required' });
  }
  if (password.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
  }
  if (password !== password2) {
    return res.status(400).json({ message: 'Passwords do not match' });
  }
  try {
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(404).json({ message: 'Email not found' });
    }
    user.password = password; // Hashing handled by pre-save hook
    // Clear any password reset tokens if they exist on your schema
    // user.resetPasswordCode = undefined;
    // user.resetPasswordCodeExpires = undefined;
    await user.save();
    res.json({ message: 'Password has been reset successfully' });
  } catch (error) { next(error); }
});

// Commented out unused code-based reset flow
/*
router.post('/forgot-password-request', async (req, res) => { ... });
router.post('/forgot-password-verify', async (req, res) => { ... });
*/

module.exports = router;