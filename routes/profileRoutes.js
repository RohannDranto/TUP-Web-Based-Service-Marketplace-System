const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth'); // Corrected path
const { uploadProfilePicture } = require('../middleware/uploadMiddleware'); // Corrected path
const User = require('../models/User'); // Corrected path
const bcrypt = require('bcryptjs');

// --- GET CURRENT USER'S PROFILE ---
router.get('/', authMiddleware, async (req, res) => {
    try {
        // req.user is populated by authMiddleware
        // Select only the fields necessary for the profile page
        const userProfile = {
            id: req.user._id,
            firstName: req.user.firstName,
            lastName: req.user.lastName,
            email: req.user.email,
            phone: req.user.phone,
            profilePictureUrl: req.user.profilePictureUrl,
            role: req.user.role,
            // Add any other fields you want to send to the frontend
        };
        res.json(userProfile);
    } catch (error) {
        console.error('Error fetching profile:', error);
        res.status(500).json({ message: 'Server error while fetching profile' });
    }
});

// --- UPDATE USER'S CONTACT INFORMATION (Name, Phone) ---
router.put('/', authMiddleware, async (req, res) => {
    const { firstName, lastName, phone, email } = req.body; // Add email if you allow changing it
    
    try {
        const user = req.user; // User object from authMiddleware

        if (firstName) user.firstName = firstName;
        if (lastName) user.lastName = lastName;
        if (phone) user.phone = phone;

        // Handle email change carefully:
        // If email is being changed, you might want to re-verify it or ensure it's unique.
        // For simplicity here, we'll allow it, but in a real app, consider implications.
        if (email && email !== user.email) {
            const existingUser = await User.findOne({ email: email.toLowerCase() });
            if (existingUser && existingUser._id.toString() !== user._id.toString()) {
                return res.status(400).json({ message: 'Email already in use by another account.' });
            }
            user.email = email.toLowerCase();
            // Potentially set user.isVerified = false; and trigger re-verification
        }

        await user.save();
        
        // Return updated user info (selected fields)
        const updatedUserProfile = {
            id: user._id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone,
            profilePictureUrl: user.profilePictureUrl,
            role: user.role,
        };
        res.json({ message: 'Profile updated successfully', user: updatedUserProfile });

    } catch (error) {
        console.error('Error updating profile:', error);
        if (error.code === 11000) { // MongoDB duplicate key error
            return res.status(400).json({ message: 'Email already in use.' });
        }
        res.status(500).json({ message: 'Server error while updating profile' });
    }
});

// --- UPDATE USER'S PROFILE PICTURE ---
router.post('/picture', authMiddleware, uploadProfilePicture.single('profilePic'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No image file uploaded.' });
        }

        const user = req.user;
        // The path should be accessible via your static route '/uploads/profile_pictures/filename.ext'
        user.profilePictureUrl = `/uploads/profile_pictures/${req.file.filename}`;
        await user.save();

        res.json({ 
            message: 'Profile picture updated successfully', 
            profilePictureUrl: user.profilePictureUrl 
        });
    } catch (error) {
        console.error('Error updating profile picture:', error);
        res.status(500).json({ message: 'Server error while updating profile picture.' });
    }
}, (error, req, res, next) => { // Error handler specifically for multer
    if (error instanceof multer.MulterError) {
        return res.status(400).json({ message: error.message });
    } else if (error) {
        return res.status(400).json({ message: error.message }); // Catches "Not an image!" error
    }
    next();
});


// --- CHANGE USER'S PASSWORD ---
router.put('/password', authMiddleware, async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: 'Current password and new password are required.' });
    }
    if (newPassword.length < 6) {
        return res.status(400).json({ message: 'New password must be at least 6 characters long.' });
    }

    try {
        const user = req.user;
        const isMatch = await user.comparePassword(currentPassword);

        if (!isMatch) {
            return res.status(400).json({ message: 'Incorrect current password.' });
        }

        user.password = newPassword; // The pre-save hook in User.js will hash it
        await user.save();

        res.json({ message: 'Password changed successfully.' });
    } catch (error) {
        console.error('Error changing password:', error);
        res.status(500).json({ message: 'Server error while changing password.' });
    }
});


// --- APPLY AS TASKER ---
router.post('/apply-tasker', authMiddleware, async (req, res) => {
    try {
        const user = req.user;

        // Logic for applying as tasker:
        // You might have different conditions or checks here.
        // For now, we'll simply change the role if they are not already a tasker or admin.
        if (user.role === 'buyer' || user.role === 'none') {
            user.role = 'tasker'; // Or 'both' if a user can be buyer and tasker simultaneously
                                // and 'tasker' just means they applied for tasker capabilities.
                                // The model has 'tasker' and 'both'. Let's aim for 'tasker' first.
            user.applicantStatus = 'pending'; // If an admin needs to approve
            // user.taskerType = "SomeDefaultType"; // If applicable
            await user.save();
            res.json({ message: 'Successfully applied to be a Tasker. Your application is pending review.', role: user.role });
        } else if (user.role === 'tasker' || user.role === 'both') {
            res.status(400).json({ message: 'You are already a tasker or have applied.' });
        } else if (user.role === 'admin') {
            res.status(400).json({ message: 'Admins cannot apply to be taskers through this route.' });
        } else {
            res.status(400).json({ message: 'Invalid current role for tasker application.' });
        }
    } catch (error) {
        console.error('Error applying as tasker:', error);
        res.status(500).json({ message: 'Server error during tasker application.' });
    }
});


module.exports = router;