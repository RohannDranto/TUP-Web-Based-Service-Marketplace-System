// tup-web-based-service-marketplace/routes/userRoutes.js
const express = require('express');
const router = express.Router();
const User = require('../models/User'); // Ensure this path is correct
const auth = require('../middleware/auth'); // Ensure this path is correct
const adminAuth = require('../middleware/adminAuth'); // Ensure this path is correct
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises; // Using promises version of fs for async/await

// --- Multer Setup for Profile Pictures ---
const profilePictureDir = path.join(__dirname, '..', 'uploads', 'profile_pictures');
const profilePictureStorage = multer.diskStorage({
  destination: async function (req, file, cb) {
    try {
      await fs.mkdir(profilePictureDir, { recursive: true });
      cb(null, profilePictureDir);
    } catch (err) {
      console.error("Multer destination error for profile pictures:", err);
      cb(err);
    }
  },
  filename: function (req, file, cb) {
    const sanitizedOriginalName = path.basename(file.originalname).replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '');
    cb(null, Date.now() + '-' + sanitizedOriginalName);
  }
});

const profilePictureFileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Only .jpeg, .jpg, .png, .gif files are allowed for profile pictures!'));
};

const profilePictureUpload = multer({
  storage: profilePictureStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: profilePictureFileFilter
});


// GET user profile (for the authenticated user)
router.get('/profile', auth, async (req, res, next) => {
  try {
    // req.user is populated by auth middleware.
    // It's good practice to re-fetch to ensure latest data, though not strictly necessary if auth middleware populates well.
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
        return res.status(404).json({ message: "User not found." });
    }
    res.json(user); // Send the user object directly
  } catch (error) {
    console.error("Error fetching user profile:", error);
    next(error); // Pass to global error handler
  }
});

// PUT user profile (for basic updates by the user, e.g., name, phone, description, skills, course, tagline, username)
// This route does NOT handle profile picture uploads directly; that's for /complete-profile or a dedicated /profile-picture route.
router.put('/profile', auth, async (req, res, next) => {
  try {
    const { firstName, lastName, phone, description, skills, course, tagline, username } = req.body;
    const userToUpdate = await User.findById(req.user._id);

    if (!userToUpdate) {
        return res.status(404).json({ message: "User not found." });
    }

    if (firstName !== undefined) userToUpdate.firstName = firstName.trim();
    if (lastName !== undefined) userToUpdate.lastName = lastName.trim();
    if (phone !== undefined) userToUpdate.phone = phone.startsWith('+63') ? phone.trim() : '+63' + phone.trim().replace(/^0+/, '');
    if (description !== undefined) userToUpdate.description = description.trim();
    if (skills !== undefined) {
      userToUpdate.skills = typeof skills === 'string'
        ? skills.split(',').map(skill => skill.trim()).filter(skill => skill)
        : (Array.isArray(skills) ? skills.map(s => String(s).trim()).filter(s => s) : []);
    }
    if (course !== undefined) userToUpdate.course = course.trim();
    if (tagline !== undefined) userToUpdate.tagline = tagline.trim();

    if (username !== undefined) {
        const usernameTrimmed = username.trim();
        if (usernameTrimmed !== userToUpdate.username) { // Only proceed if username is actually changing
            // Check if the new username is already taken by another user
            const existingUserByUsername = await User.findOne({ username: usernameTrimmed, _id: { $ne: userToUpdate._id } });
            if (existingUserByUsername) {
                return res.status(400).json({ message: 'Username already taken.' });
            }
            userToUpdate.username = usernameTrimmed;
        }
    }

    await userToUpdate.save();

    const updatedUser = await User.findById(userToUpdate._id).select('-password');
    res.json({ message: 'Profile updated successfully', user: updatedUser });
  } catch (error) {
    console.error("Error updating profile:", error);
     if (error.code === 11000 && error.keyPattern && error.keyPattern.username) { // MongoDB duplicate key error for username
        return res.status(400).json({ message: 'Username already taken (database constraint).' });
    }
    next(error);
  }
});

// PUT /api/users/complete-profile (Step 2 of Signup, also for general profile picture updates)
router.put('/complete-profile', auth, profilePictureUpload.single('profilePicture'), async (req, res, next) => {
  try {
    const { description, skills, course } = req.body;
    const userToUpdate = await User.findById(req.user._id);

    if (!userToUpdate) {
      if (req.file && req.file.path) {
          try { await fs.unlink(req.file.path); } catch (e) { console.error("Error cleaning up profile picture after user not found:", e); }
      }
      return res.status(404).json({ message: 'User not found' });
    }

    if (description !== undefined) userToUpdate.description = description.trim();
    if (skills !== undefined) {
      userToUpdate.skills = typeof skills === 'string'
        ? skills.split(',').map(skill => skill.trim()).filter(skill => skill)
        : (Array.isArray(skills) ? skills.map(s => String(s).trim()).filter(s => s) : []);
    } else if (userToUpdate.isNew || skills === '') { // Clear skills if explicitly empty or for new user
        userToUpdate.skills = [];
    }
    if (course !== undefined) userToUpdate.course = course.trim();

    if (req.file) {
      const newProfilePicPath = `/uploads/profile_pictures/${req.file.filename}`;
      // Delete old profile picture if it exists and is different from the new one
      if (userToUpdate.profilePictureUrl && userToUpdate.profilePictureUrl !== newProfilePicPath) {
          try {
              const oldPicAbsolutePath = path.join(__dirname, '..', userToUpdate.profilePictureUrl);
              if (await fs.stat(oldPicAbsolutePath).catch(() => null)) {
                  await fs.unlink(oldPicAbsolutePath);
                  console.log("Old profile picture deleted:", userToUpdate.profilePictureUrl);
              }
          } catch (e) {
              console.error("Error deleting old profile picture:", e.message);
          }
      }
      userToUpdate.profilePictureUrl = newProfilePicPath;
    }

    // Status update logic:    // Update user status after profile completion
    if (userToUpdate.status === 'incomplete-profile') {
        // Check if they have all required info based on their role
        const hasRequiredInfo = 
            userToUpdate.description && // All users need a description
            userToUpdate.studentIdUrl && // All users need student ID
            userToUpdate.role && // Must have selected a role
            userToUpdate.role !== 'none' && // Role must be valid
            (
                userToUpdate.role === 'buyer' || // Buyers don't need skills
                (userToUpdate.skills && userToUpdate.skills.length > 0) // Taskers/Both need skills
            );

        if (hasRequiredInfo) {
            // If not verified, set to pending admin verification
            // If already verified (rare case), set to active
            userToUpdate.status = userToUpdate.isVerified ? 'active' : 'pending';
        }
    }

    await userToUpdate.save();

    const userResponse = await User.findById(userToUpdate._id).select('-password');
    res.json({ message: 'Profile information updated successfully.', user: userResponse });

  } catch (error) {
    console.error("Error completing/updating profile:", error);
    if (req.file && req.file.path) { // Cleanup uploaded file if error occurs
        try { await fs.unlink(req.file.path); } catch (e) { console.error("Error cleaning up profile picture after failed profile update:", e); }
    }
    if (error instanceof multer.MulterError) {
        return res.status(400).json({ message: `File upload error: ${error.message}` });
    }
    next(error);
  }
});

// PUT /api/users/role (User sets their role and preferences)
router.put('/role', auth, async (req, res, next) => {
  try {
    const { role, buyerCategory, taskerType } = req.body;
    const allowedRoles = ['buyer', 'tasker', 'both'];

    if (!role || !allowedRoles.includes(role)) { // Ensure role is provided and valid
      return res.status(400).json({ message: 'Invalid or missing role selection' });
    }

    const userToUpdate = await User.findById(req.user._id);
    if(!userToUpdate) {
        return res.status(404).json({message: "User not found"});
    }

    if (userToUpdate.role === 'admin') {
      return res.status(403).json({ message: 'Admins cannot change their role through this endpoint.' });
    }

    // Update role and role-specific preferences
    userToUpdate.role = role;
    userToUpdate.buyerCategory = (role === 'buyer' || role === 'both') ? (buyerCategory || null) : null;
    userToUpdate.taskerType = (role === 'tasker' || role === 'both') ? (taskerType || null) : null;

    // If a non-admin role is selected, ensure isAdmin is false
    if (role === 'buyer' || role === 'tasker' || role === 'both') {
        userToUpdate.isAdmin = false;
    }

    // After role selection, user needs to:
    // 1. Have uploaded student ID (done at registration)
    // 2. Complete their profile (will be done in next step)
    // 3. Get admin verification
    if (!userToUpdate.studentIdUrl) {
        return res.status(400).json({ 
            message: 'Student ID is required before selecting a role. Please register again.' 
        });
    }

    // If user was previously verified by admin (rare case), keep verification
    // Otherwise, they need admin verification after completing their profile
    if (!userToUpdate.isVerified) {
        userToUpdate.status = 'pending'; // Will need admin verification after profile completion
    }

    // Mark that they need to complete their profile next
    if (userToUpdate.status !== 'suspended') {
        userToUpdate.status = 'incomplete-profile';
    }
    // If status was 'incomplete-profile', it will now become 'active' (if not suspended and studentIdUrl exists).

    await userToUpdate.save();

    const userResponse = await User.findById(userToUpdate._id).select('-password');
    res.json({ message: 'Role and preferences updated successfully!', user: userResponse });
  } catch (error) {
    console.error("Error updating user role:", error);
    next(error);
  }
});


// --- ADMIN ROUTES ---
// GET all users (admin only)
router.get('/', auth, adminAuth, async (req, res, next) => {
  try {
    const users = await User.find().select('-password'); // Exclude passwords
    res.json(users);
  } catch (error) {
    console.error("Admin: Error fetching users:", error);
    next(error);
  }
});

// GET user by ID (admin only)
router.get('/:userId', auth, adminAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    console.error("Admin: Error fetching user details:", error);
    if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid User ID format.' });
    next(error);
  }
});

// PUT Verify user account (admin only) - This specifically handles the 'isVerified' flag
router.put('/:userId/verify', auth, adminAuth, async (req, res, next) => {
  try {
    const userToVerify = await User.findById(req.params.userId);
    if (!userToVerify) {
      return res.status(404).json({ message: 'User not found' });
    }    userToVerify.isVerified = true;

    // Only update status if user has completed all required steps
    if (userToVerify.role && userToVerify.role !== 'none' && // Has selected role
        userToVerify.studentIdUrl && // Has uploaded student ID
        userToVerify.status !== 'suspended') { // Not suspended
        
        // Check if they have completed their profile
        const hasCompletedProfile = userToVerify.description || 
            (userToVerify.role === 'buyer') || // Buyers don't need skills
            (userToVerify.skills && userToVerify.skills.length > 0); // Taskers need skills
        
        if (hasCompletedProfile) {
            userToVerify.status = 'active';
        } else {
            userToVerify.status = 'incomplete-profile';
        }
    } else if (userToVerify.status === 'pending' && !userToVerify.role) {
        // If they haven't selected a role yet
        userToVerify.status = 'incomplete-profile';
    }
    // If role is 'none', they remain 'pending' or their current status until they select a role.
    // If suspended, verification doesn't automatically unsuspend.

    await userToVerify.save();
    const updatedUser = await User.findById(userToVerify._id).select('-password');
    res.json({ message: 'User verified successfully', user: updatedUser });
  } catch (error) {
    console.error("Admin: Error verifying user:", error);
    if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid User ID format.' });
    next(error);
  }
});

// PUT Update user status (admin only) - For general status changes by admin
router.put('/:userId/status', auth, adminAuth, async (req, res, next) => {
  try {
    const { status, reason, note } = req.body; // Admin can provide reason/note for the change
    const userToUpdate = await User.findById(req.params.userId);

    if (!userToUpdate) {
      return res.status(404).json({ message: 'User not found' });
    }
    const validStatuses = ['pending', 'active', 'suspended', 'incomplete-profile'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid or missing status value. Valid statuses are: ' + validStatuses.join(', ') });
    }

    userToUpdate.status = status;
    if (status === 'active') {
      userToUpdate.isVerified = true; // Admin explicitly activating implies verification.
    } else if (status === 'pending' || status === 'incomplete-profile') {
      // If admin sets back to pending/incomplete, it might imply re-verification or profile completion is needed.
      // Policy decision: should this also set isVerified = false?
      // For now, if they were verified, they remain verified unless explicitly un-verified by another action.
    }
    // If status is 'suspended', isVerified status remains as is.

    // Optionally log this admin action (you'd need an adminActions array in your User schema)
    // userToUpdate.adminActions.push({
    //   action: `status_changed_to_${status}`,
    //   by: req.user._id, // The admin performing the action
    //   reason: reason || null,
    //   note: note || null,
    //   timestamp: new Date()
    // });

    await userToUpdate.save();
    const updatedUser = await User.findById(userToUpdate._id).select('-password');
    res.json({ message: `User status updated to ${status}.`, user: updatedUser });
  } catch (error) {
    console.error("Admin: Error updating user status:", error);
    if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid User ID format.' });
    next(error);
  }
});

module.exports = router;