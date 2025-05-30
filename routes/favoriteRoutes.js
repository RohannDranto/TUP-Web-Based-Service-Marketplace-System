// tup-web-based-service-marketplace/routes/favoriteRoutes.js
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
const Gig = require('../models/Gig'); // To populate gig details

// GET /api/favorites - Get all favorited gigs for the authenticated user
router.get('/', auth, async (req, res, next) => {
    try {
        const userWithFavorites = await User.findById(req.user._id)
            .populate({
                path: 'favoriteGigs',
                model: 'Gig', 
                populate: { 
                    path: 'user', // Provider of the gig
                    select: 'firstName lastName profilePictureUrl' 
                },
                select: 'name type rate imageUrls user status averageRating reviewCount' // Select desired gig fields
            });

        if (!userWithFavorites) {
            return res.status(404).json({ message: "User not found." });
        }
        res.json({ favorites: userWithFavorites.favoriteGigs || [] });
    } catch (error) {
        console.error("Error fetching user's favorites:", error);
        next(error);
    }
});

// POST /api/favorites/:gigId - Add a gig to user's favorites
router.post('/:gigId', auth, async (req, res, next) => {
    try {
        const gigId = req.params.gigId;
        
        const gigExists = await Gig.findById(gigId);
        if (!gigExists) {
            return res.status(404).json({ message: "Gig not found." });
        }

        // Use findByIdAndUpdate to atomically add to set (prevents duplicates)
        const updatedUser = await User.findByIdAndUpdate(
            req.user._id,
            { $addToSet: { favoriteGigs: gigId } }, // $addToSet adds only if not already present
            { new: true } // Return the updated document
        ).populate('favoriteGigs'); // Optionally re-populate if needed for response

        if (!updatedUser) {
            return res.status(404).json({ message: "User not found." });
        }
        
        // Check if it was actually added or already existed
        const wasAdded = updatedUser.favoriteGigs.map(id => id.toString()).includes(gigId);

        res.json({ 
            message: wasAdded ? "Gig added to favorites." : "Gig already in favorites.", 
            favorites: updatedUser.favoriteGigs // Send back the updated list of IDs or populated list
        });

    } catch (error) {
        console.error("Error adding gig to favorites:", error);
        if (error.kind === 'ObjectId') {
            return res.status(400).json({ message: "Invalid Gig ID format." });
        }
        next(error);
    }
});

// DELETE /api/favorites/:gigId - Remove a gig from user's favorites
router.delete('/:gigId', auth, async (req, res, next) => {
    try {
        const gigId = req.params.gigId;
        
        const updatedUser = await User.findByIdAndUpdate(
            req.user._id,
            { $pull: { favoriteGigs: gigId } }, // $pull removes the item
            { new: true }
        ).populate('favoriteGigs');

        if (!updatedUser) {
            return res.status(404).json({ message: "User not found." });
        }
        
        res.json({ 
            message: "Gig removed from favorites.", 
            favorites: updatedUser.favoriteGigs 
        });
    } catch (error) {
        console.error("Error removing gig from favorites:", error);
        if (error.kind === 'ObjectId') {
            return res.status(400).json({ message: "Invalid Gig ID format." });
        }
        next(error);
    }
});

module.exports = router;