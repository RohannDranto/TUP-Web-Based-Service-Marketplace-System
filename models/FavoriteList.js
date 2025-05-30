// tup-web-based-service-marketplace/models/FavoriteList.js
const mongoose = require('mongoose');

const favoriteListSchema = new mongoose.Schema({
    user: { // The user who owns this list
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    name: {
        type: String,
        required: [true, "List name is required."],
        trim: true,
        maxlength: [100, "List name cannot exceed 100 characters."]
    },
    description: {
        type: String,
        trim: true,
        maxlength: [500, "Description cannot exceed 500 characters."],
        default: ''
    },
    isPrivate: {
        type: Boolean,
        default: true // Lists are private by default
    },
    gigs: [{ // Array of Gig ObjectIds saved in this list
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Gig'
    }],
    // Optional: If you want to save sellers or other inspiration items directly
    // sellers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    // inspirations: [{ type: String }], // Could be URLs or notes
    coverImageUrl: { // Optional custom cover image for the list card
        type: String,
        default: null
    }
}, { timestamps: true }); // Adds createdAt and updatedAt automatically

// Index for faster querying of lists by user
favoriteListSchema.index({ user: 1 });

module.exports = mongoose.model('FavoriteList', favoriteListSchema);