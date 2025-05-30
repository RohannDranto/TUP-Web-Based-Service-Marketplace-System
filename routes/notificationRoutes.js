// tup-web-based-service-marketplace/routes/notificationRoutes.js
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Notification = require('../models/Notification');

// GET /api/notifications - Get notifications for the logged-in user
router.get('/', auth, async (req, res, next) => {
    try {
        const userId = req.user._id;
        const limit = parseInt(req.query.limit) || 10; // Default to 10 notifications
        const page = parseInt(req.query.page) || 1;   // For pagination
        console.log(`[NotificationRoutes /] Attempting to find notifications for userId: ${userId}, page: ${page}, limit: ${limit}`); // ADDED LOG

        const notifications = await Notification.find({ user: userId })
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);
        console.log(`[NotificationRoutes /] Found ${notifications.length} notifications for userId: ${userId}`); // ADDED LOG

        const totalNotifications = await Notification.countDocuments({ user: userId });
        const unreadCount = await Notification.countDocuments({ user: userId, isRead: false });
        console.log(`[NotificationRoutes /] Total: ${totalNotifications}, Unread: ${unreadCount} for userId: ${userId}`); // ADDED LOG

        res.json({
            notifications,
            unreadCount,
            currentPage: page,
            totalPages: Math.ceil(totalNotifications / limit),
            totalNotifications
        });
    } catch (error) {
        console.error("Error fetching notifications:", error);
        next(error);
    }
});

// GET /api/notifications/unread-count - Get only the count of unread notifications
router.get('/unread-count', auth, async (req, res, next) => {
    try {
        const userId = req.user._id;
        console.log(`[NotificationRoutes /unread-count] Attempting to count unread for userId: ${userId}`); // ADDED LOG
        const unreadCount = await Notification.countDocuments({ user: userId, isRead: false });
        console.log(`[NotificationRoutes /unread-count] Found unreadCount: ${unreadCount} for userId: ${userId}`); // ADDED LOG
        res.json({ unreadCount });
    } catch (error) {
        console.error("Error fetching unread notification count:", error);
        next(error);
    }
});


// PUT /api/notifications/mark-read/:id - Mark a specific notification as read
router.put('/mark-read/:id', auth, async (req, res, next) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            { _id: req.params.id, user: req.user._id }, // Ensure user owns notification
            { isRead: true },
            { new: true }
        );

        if (!notification) {
            return res.status(404).json({ message: 'Notification not found or not authorized.' });
        }
        res.json({ message: 'Notification marked as read.', notification });
    } catch (error) {
        console.error("Error marking notification as read:", error);
        next(error);
    }
});

// PUT /api/notifications/mark-all-read - Mark all notifications for the user as read
router.put('/mark-all-read', auth, async (req, res, next) => {
    try {
        await Notification.updateMany(
            { user: req.user._id, isRead: false },
            { $set: { isRead: true } }
        );
        const unreadCount = await Notification.countDocuments({ user: req.user._id, isRead: false });
        res.json({ message: 'All notifications marked as read.', unreadCount });
    } catch (error) {
        console.error("Error marking all notifications as read:", error);
        next(error);
    }
});

// (Optional) DELETE /api/notifications/:id - Delete a specific notification
router.delete('/:id', auth, async (req, res, next) => {
    try {
        const notification = await Notification.findOneAndDelete({ _id: req.params.id, user: req.user._id });
        if (!notification) {
            return res.status(404).json({ message: 'Notification not found or not authorized.' });
        }
        res.json({ message: 'Notification deleted.' });
    } catch (error) {
        console.error("Error deleting notification:", error);
        next(error);
    }
});


// Helper function to be called from other services/routes to create notifications
// This function would NOT be an HTTP endpoint itself but a utility.
// You could place this in a `services/notificationService.js` file or similar.
async function createNotification(userId, type, title, message, link = null, relatedEntity = null) {
    try {
        if (!userId || !type || !title || !message) {
            console.warn("Missing required fields for creating notification.");
            return null;
        }
        const notification = new Notification({
            user: userId,
            type,
            title,
            message,
            link,
            relatedEntity
        });
        await notification.save(); // This saves the notification
        console.log(`Notification created for user ${userId}: ${type} - ${title}`);
        // TODO: If using WebSockets, emit an event to the user here // This comment is slightly misleading, as the WS emit is handled in serviceRoutes.js
        return notification;
    } catch (error) {
        console.error("Error in createNotification utility:", error);
        return null; 
    }
}

module.exports = { router, createNotification }; // Export createNotification if used within the same file's scope by other parts
// Or more typically: module.exports = router; and import createNotification from a service file.