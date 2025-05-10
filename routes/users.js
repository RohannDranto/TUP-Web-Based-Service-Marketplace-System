const express = require('express');
const router = express.Router();
const User = require('../models/User');
const auth = require('../middleware/auth');

// Get user profile
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching user profile' });
  }
});

// Update user profile
router.put('/profile', auth, async (req, res) => {
  try {
    const { firstName, lastName, phone } = req.body;
    const user = await User.findById(req.user._id);

    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (phone) user.phone = phone;

    await user.save();
    res.json({ message: 'Profile updated successfully', user });
  } catch (error) {
    res.status(500).json({ message: 'Error updating profile' });
  }
});

// Get all users (admin only)
router.get('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const users = await User.find().select('-password');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching users' });
  }
});

// Verify user account (admin only)
router.put('/:userId/verify', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.isVerified = true;
    user.status = 'active';
    await user.save();

    res.json({ 
      message: 'User verified successfully', 
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        status: user.status,
        isVerified: user.isVerified
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error verifying user' });
  }
});

// Update user status (admin only)
router.put('/:userId/status', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    console.log('PUT /:userId/status body:', req.body);
    const { status } = req.body;
    const user = await User.findById(req.params.userId);

    if (!user) {
      console.error('User not found:', req.params.userId);
      return res.status(404).json({ message: 'User not found' });
    }

    if (!status || !['pending', 'active', 'suspended'].includes(status)) {
      console.error('Invalid or missing status:', status);
      return res.status(400).json({ message: 'Invalid or missing status value', received: status });
    }

    user.status = status;
    if (status === 'active') {
      user.isVerified = true;
    }

    try {
      await user.save();
    } catch (saveError) {
      console.error('Error saving user:', saveError);
      return res.status(500).json({ message: 'Error saving user', error: saveError.message });
    }

    res.json({ message: 'User status updated successfully', user });
  } catch (error) {
    console.error('Error updating user status:', error);
    res.status(500).json({ message: 'Error updating user status', error: error.message });
  }
});

// Get user by ID (admin only)
router.get('/:userId', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    const user = await User.findById(req.params.userId).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching user details' });
  }
});

// Update user role (self-service, not for admin)
router.put('/role', auth, async (req, res) => {
  try {
    const { role, buyerCategory, taskerType } = req.body;
    const allowedRoles = ['buyer', 'tasker', 'both'];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ message: 'Invalid role selection' });
    }
    if (req.user.role === 'admin') {
      return res.status(403).json({ message: 'Admins cannot change role' });
    }
    req.user.role = role;
    if (role === 'buyer' || role === 'both') {
      req.user.buyerCategory = buyerCategory || null;
    } else {
      req.user.buyerCategory = null;
    }
    if (role === 'tasker' || role === 'both') {
      req.user.taskerType = taskerType || null;
    } else {
      req.user.taskerType = null;
    }
    // If not suspended, activate the user
    if (req.user.status !== 'suspended') {
      req.user.status = 'active';
      req.user.isVerified = true;
    }
    await req.user.save();
    res.json({ message: 'Role and preferences updated successfully', user: req.user });
  } catch (error) {
    res.status(500).json({ message: 'Error updating role' });
  }
});

module.exports = router; 