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

        const userId = req.params.userId;
        const { status, reason, duration } = req.body; // Extract reason and duration from the request body

        if (!userId) {
            return res.status(400).json({ message: 'User ID is required' });
        }

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (!status || !['pending', 'active', 'suspended'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status value' });
        }

        //If the status being updated is suspended, we need to add a suspension until date
        if (status === 'suspended') {
            if (!reason) {
                return res.status(400).json({ message: 'Reason for suspension is required' });
            }

            let suspendUntil;

            if (duration === 'permanent') {
                suspendUntil = null; // Permanent suspension is stored as null
            } else {
                const durationDays = parseInt(duration, 10); // Parse duration to Number, base 10
                if (isNaN(durationDays) || durationDays <= 0) {
                    return res.status(400).json({ message: 'Invalid duration value' });
                }

                suspendUntil = new Date();
                suspendUntil.setDate(suspendUntil.getDate() + durationDays);
            }

            //Update suspension data in db
            user.suspension = {
                reason: reason,
                suspendedUntil: suspendUntil
            };
        } else if (status === 'active') {
            //If the status is active, then clear suspension data from user
            user.suspension = undefined;
        }

        user.status = status;

        await user.save();

        //Return user
        res.json({ message: 'User status updated successfully', user });
    } catch (error) {
        console.error('Error updating user status:', error);
        res.status(500).json({ message: 'Error updating user status' });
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

// GET all users for settings (with applicant status filter)
router.get('/settings', auth, async (req, res) => {
    try {
        console.log('HIT /api/users/settings', req.user);

        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. Admin only.' });
        }

        const { applicantStatus } = req.query;
        let query = {};
        if (applicantStatus && applicantStatus !== 'all') {
            query.applicantStatus = applicantStatus;
        }

        const users = await User.find(query)
            .select('-password -__v')
            .sort({ lastName: 1, firstName: 1 });

        console.log('Fetched users:', users.length, users.map(u => u._id));

        const formattedUsers = users.map(user => {
            // Log each user for debugging
            console.log('User:', user._id, user.firstName, user.lastName, user.status, user.applicantStatus);
            return {
                _id: user._id || '',
                firstName: user.firstName || '',
                lastName: user.lastName || '',
                email: user.email || '',
                phone: user.phone || '',
                status: user.status || 'pending',
                role: user.role || 'none',
                isVerified: user.isVerified || false,
                applicantStatus: user.applicantStatus || 'pending',
                studentIdUrl: user.studentIdUrl || '',
                suspension: user.suspension || null,
                createdAt: user.createdAt || new Date(),
                updatedAt: user.updatedAt || new Date(),
                buyerCategory: user.buyerCategory || null,
                taskerType: user.taskerType || null
            };
        });

        res.json(formattedUsers);
    } catch (error) {
        console.error('Error fetching users for settings:', error);
        res.status(500).json({ 
            message: 'Error fetching users for settings',
            error: error.message,
            stack: error.stack // Always include stack for now
        });
    }
});

// PUT ban a user
router.put('/:id/ban', auth, async (req, res) => {
    try {
        // Find a user by their ID and update their status to 'banned'
        const user = await User.findByIdAndUpdate(
            req.params.id,  // The ID of the user to update (from the URL parameters)
            { status: 'banned' }, // The update to apply: set 'status' to 'banned'
            { new: true }      // Options: 'new: true' means return the modified document rather than the original
        );

        // Check if a user was found and updated. If not, it means there's no such user.
        if (!user) {
            // If no user was found with the given ID, respond with a 404 (Not Found) status
            return res.status(404).json({ message: 'User not found' });
        }

        // If the user was successfully banned, respond with a success message and the updated user object
        res.json({ message: 'User banned successfully', user });
    } catch (error) {
        // If an error occurred during the process (e.g., database error), log the error to the console
        console.error('Error banning user:', error);
        // Respond with a 500 (Internal Server Error) status and an error message
        res.status(500).json({ message: 'Error banning user' });
    }
});

// PUT unban a user
router.put('/:id/unban', auth, async (req, res) => {
    try {
        // Find a user by their ID and update their status to 'active'
        const user = await User.findByIdAndUpdate(
            req.params.id,  // The ID of the user to update (from the URL parameters)
            { status: 'active' }, // The update to apply: set 'status' to 'active'
            { new: true }      // Options: 'new: true' means return the modified document rather than the original
        );

        // Check if a user was found and updated. If not, it means there's no such user.
        if (!user) {
            // If no user was found with the given ID, respond with a 404 (Not Found) status
            return res.status(404).json({ message: 'User not found' });
        }

        // If the user was successfully unbanned, respond with a success message and the updated user object
        res.json({ message: 'User unbanned successfully', user });
    } catch (error) {
        // If an error occurred during the process (e.g., database error), log the error to the console
        console.error('Error unbanning user:', error);
        // Respond with a 500 (Internal Server Error) status and an error message
        res.status(500).json({ message: 'Error unbanning user' });
    }
});

// PUT: Change user role (admin only)
router.put('/:userId/role', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. Admin only.' });
        }
        const { userId } = req.params;
        const { role, buyerCategory, taskerType } = req.body;
        const allowedRoles = ['buyer', 'tasker', 'both', 'admin'];
        if (!allowedRoles.includes(role)) {
            return res.status(400).json({ message: 'Invalid role selection' });
        }
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        user.role = role;
        if (role === 'buyer') {
            user.buyerCategory = buyerCategory || null;
            user.taskerType = null;
        } else if (role === 'tasker') {
            user.taskerType = taskerType || null;
            user.buyerCategory = null;
        } else if (role === 'both') {
            user.buyerCategory = buyerCategory || null;
            user.taskerType = taskerType || null;
        } else if (role === 'admin') {
            user.buyerCategory = null;
            user.taskerType = null;
        }
        await user.save();
        const userObj = user.toObject();
        delete userObj.password;
        res.json({ message: 'User role updated successfully', user: userObj });
    } catch (error) {
        console.error('Error updating user role:', error);
        res.status(500).json({ message: 'Error updating user role' });
    }
});

module.exports = router; 