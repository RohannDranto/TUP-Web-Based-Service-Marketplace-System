// tup-web-based-service-marketplace/models/Notification.js
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    user: { // The user who will receive this notification
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    type: { // e.g., 'new_order', 'order_update', 'new_message', 'gig_approved', 'gig_denied'
        type: String,
        required: true,
        enum: [
            'new_order', 'order_accepted', 'order_rejected', 'order_in_progress', 'order_completed', 'order_cancelled',
            'new_message', 
            'gig_approved', 'gig_denied', 'gig_requires_changes',
            'new_review',
            'system_announcement' 
            // Add more types as needed
        ]
    },
    title: { // Short title for the notification
        type: String,
        required: true,
        trim: true
    },
    message: { // More detailed message content
        type: String,
        required: true,
        trim: true
    },
    link: { // Optional link to navigate to when the notification is clicked (e.g., /orders/123, /gigs/abc)
        type: String,
        trim: true
    },
    isRead: {
        type: Boolean,
        default: false
    },
    relatedEntity: { // Optional: Store ID of related entity (e.g., Order ID, Gig ID, Message Thread ID)
        type: mongoose.Schema.Types.ObjectId,
        // refPath: 'relatedEntityType' // If you need dynamic referencing
    },
    // relatedEntityType: { // if using refPath
    //     type: String,
    //     enum: ['Order', 'Gig', 'MessageThread'] // Example
    // },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 }); // Common query pattern

module.exports = mongoose.model('Notification', notificationSchema);