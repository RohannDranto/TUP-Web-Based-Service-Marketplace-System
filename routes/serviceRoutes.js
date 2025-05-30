// tup-web-based-service-marketplace/routes/serviceRoutes.js
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const auth = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const Gig = require('../models/Gig');
const User = require('../models/User'); // Not directly used in this snippet but often needed
const WebSocket = require('ws'); // Required for WebSocket.OPEN check

// Conditionally import createNotification function
let createNotification = async (userId, type, title, message, link, relatedEntity) => {
    console.warn(`SERVICE_ROUTES: createNotification STUB called for user ${userId}, type ${type}. Real implementation not available or not imported correctly.`);
    return Promise.resolve(null); // Return a resolved promise for stub
};
try {
    // Assuming notificationRoutes.js exports an object { router, createNotification }
    const notificationModule = require('./notificationRoutes');
    if (notificationModule && typeof notificationModule.createNotification === 'function') {
        createNotification = notificationModule.createNotification;
        console.log("SERVICE_ROUTES: Successfully imported createNotification from notificationRoutes.");
    } else {
        console.warn("SERVICE_ROUTES: createNotification function not found in notificationRoutes module. Notifications will use a STUB.");
    }
} catch (e) {
    console.warn("SERVICE_ROUTES: Could not import notificationRoutes module for createNotification. Notifications will use a STUB.", e.message);
}


const gigImagesDir = path.join(__dirname, '..', 'uploads', 'gig_images');
const storage = multer.diskStorage({
  destination: async function (req, file, cb) {
    try {
      await fs.mkdir(gigImagesDir, { recursive: true });
      cb(null, gigImagesDir);
    } catch (err) {
      console.error("Multer destination error:", err);
      cb(err);
    }
  },
  filename: function (req, file, cb) {
    const sanitizedOriginalName = path.basename(file.originalname).replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '');
    cb(null, Date.now() + '-' + sanitizedOriginalName);
  }
});

const imageFileFilter = (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|gif/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (mimetype && extname) { return cb(null, true); }
    else { cb(new Error('Invalid file type. Only JPEG, JPG, PNG, GIF images are allowed.'), false); }
};

const upload = multer({ storage: storage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: imageFileFilter });

// =============================================
// PUBLIC AND TASKER-SPECIFIC ROUTES
// =============================================

// NEW: Endpoint for search suggestions
router.get('/suggestions', async (req, res, next) => {
    try {
        const query = req.query.query || '';
        if (!query.trim()) {
            return res.json({ suggestions: [] });
        }

        // Search for gig names starting with the query, case-insensitive
        // Limit to a reasonable number, e.g., 10, and select only the name field.
        const gigs = await Gig.find(
            { name: { $regex: `^${query}`, $options: 'i' }, status: 'active' },
            { name: 1, _id: 0 } // Select only the name, exclude _id
        ).limit(10).lean();

        // Extract unique names
        const suggestions = [...new Set(gigs.map(gig => gig.name))];

        res.json({ suggestions });
    } catch (error) {
        console.error("Error fetching search suggestions:", error);
        next(error);
    }
});

router.get('/all', async (req, res, next) => {
  try {
    const gigs = await Gig.find({ status: 'active' })
        .populate('user', 'firstName lastName profilePictureUrl overallRating totalReviews username')
        .sort({ createdAt: -1 }).lean();
    res.json({ gigs });
  } catch (error) { console.error("Error fetching all active gigs:", error); next(error); }
});

router.get('/public/details/:id', async (req, res, next) => {
    try {
        const gig = await Gig.findById(req.params.id)
            .populate('user', 'firstName lastName email profilePictureUrl description skills course tagline overallRating totalReviews ordersCompleted isOnline status lastActiveAt avgResponseTime username');
        if (!gig) { return res.status(404).json({ message: 'Service not found.' }); }
        if (gig.status !== 'active') {
            let isOwner = false; const token = req.header('Authorization')?.replace('Bearer ', '');
            if(token && process.env.JWT_SECRET){
                try { const decoded = jwt.verify(token, process.env.JWT_SECRET);
                    if (decoded && gig.user && gig.user._id.equals(decoded.userId)) { isOwner = true; }
                } catch(e) { /* ignore token errors */ }
            }
            if(!isOwner) { return res.status(403).json({ message: 'This service is currently not available to the public.' });}
        }
        res.json(gig);
    } catch (error) {
        console.error("Error fetching public gig details:", error);
        if (error.kind === 'ObjectId' || error.name === 'CastError') { return res.status(400).json({ message: 'Invalid service ID format.' });}
        next(error);
    }
});

router.get('/', auth, async (req, res, next) => {
  try {
    const { status: statusQuery } = req.query;
    const query = { user: req.user._id };
    console.log(`SERVICE_ROUTES (GET /): User ${req.user._id} requested gigs. Status query: '${statusQuery}'`);

    if (statusQuery && statusQuery.toLowerCase() !== 'all' && statusQuery.trim() !== '') {
        const lowerStatus = statusQuery.toLowerCase();
        if (lowerStatus === 'pending') { query.status = 'pending-approval'; }
        else if (lowerStatus === 'requires changes' || lowerStatus === 'requires-changes') { query.status = 'requires-changes'; }
        else if (Gig.schema.path('status').enumValues.includes(lowerStatus)) { query.status = lowerStatus; }
        else { console.warn(`SERVICE_ROUTES (GET /): Unknown status query '${statusQuery}', fetching all for user ${req.user._id}.`); }
    }
    console.log("SERVICE_ROUTES (GET /): Final DB Query for gigs:", JSON.stringify(query));

    const gigs = await Gig.find(query).sort({ createdAt: -1 }).lean();
    console.log(`SERVICE_ROUTES (GET /): Found ${gigs.length} gigs matching query for user ${req.user._id}.`);

    const allUserGigsForCount = await Gig.find({ user: req.user._id }).select('status').lean();
    console.log(`SERVICE_ROUTES (GET /): Total raw gigs found for user ${req.user._id} (for counts): ${allUserGigsForCount.length}`);

    const counts = { all: 0, active: 0, pending: 0, draft: 0, denied: 0, paused: 0, "requires-changes": 0 };
    counts.all = allUserGigsForCount.length;
    allUserGigsForCount.forEach(g => {
        if (g.status === 'pending-approval') { counts.pending++; }
        else if (g.status === 'requires-changes') { counts["requires-changes"]++; }
        else if (counts.hasOwnProperty(g.status)) { counts[g.status]++; }
        else if (g.status) { console.warn(`SERVICE_ROUTES (GET /): Unaccounted status '${g.status}' for user ${req.user._id} during count calculation.`); }
    });
    console.log("SERVICE_ROUTES (GET /): Calculated counts to send for user", req.user._id, ":", JSON.stringify(counts));

    res.json({ gigs, counts });
  } catch (error) {
    console.error("Error fetching user's gigs (GET /api/services):", error);
    next(error);
  }
});

router.post('/', auth, upload.array('images', 3), async (req, res, next) => {
  try {
    const { type, name, rate, description, tags } = req.body;
    if (!type || !name || !rate || !description) {
      if (req.files?.length) { for (const file of req.files) { try { await fs.unlink(file.path); } catch (e) { console.error("Cleanup error on create validation fail:", e);}} }
      return res.status(400).json({ message: 'Category, Title, Rate, and Description are required fields.' });
    }
    if (isNaN(parseFloat(rate)) || parseFloat(rate) <= 0) {
        if (req.files?.length) { for (const file of req.files) { try { await fs.unlink(file.path); } catch (e) { console.error("Cleanup error on rate validation fail:", e);}}}
        return res.status(400).json({ message: 'Rate must be a valid positive number.' });
    }
    if (!req.files || req.files.length === 0) { return res.status(400).json({ message: 'At least one image is required for the gig.' }); }

    const imageUrls = req.files.map(file => `/uploads/gig_images/${file.filename}`);
    const tagsArray = tags ? tags.split(',').map(tag => tag.trim().toLowerCase()).filter(tag => tag && tag.length > 0) : [];
    const gig = new Gig({ user: req.user._id, type, name: name.trim(), rate: parseFloat(rate), description: description.trim(), tags: tagsArray, imageUrls, status: 'pending-approval' });
    await gig.save();
    const populatedGig = await Gig.findById(gig._id).populate('user', 'firstName lastName email profilePictureUrl');
    res.status(201).json({ message: 'Gig created successfully! It is now pending admin approval.', gig: populatedGig });
  } catch (error) {
    console.error('Error creating gig:', error);
    if (req.files && req.files.length > 0) {
        for (const file of req.files) { try { await fs.unlink(file.path); } catch (e) { console.error("Cleanup error on create fail:", e);}}
    }
    if (error instanceof multer.MulterError) { return res.status(400).json({ message: `File upload error: ${error.message}` }); }
    if (error.name === 'ValidationError') { return res.status(400).json({ message: "Validation Error", errors: error.errors });}
    next(error);
  }
});

router.put('/:id', auth, upload.array('images', 3), async (req, res, next) => {
  try {
    const gigId = req.params.id;
    const gig = await Gig.findById(gigId);
    if (!gig) {
        if (req.files?.length) { for (const file of req.files) { try { await fs.unlink(file.path); } catch (e) { /* ignore */ }}}
        return res.status(404).json({ message: 'Gig not found.' });
    }
    if (!gig.user.equals(req.user._id)) {
        if (req.files?.length) { for (const file of req.files) { try { await fs.unlink(file.path); } catch (e) { /* ignore */ }}}
        return res.status(403).json({ message: 'Forbidden: You are not authorized to edit this gig.' });
    }

    const { name, type, description, rate, tags } = req.body;
    let { existingImageUrls } = req.body;
    const updates = {};
    let hasSubstantiveChanges = false;
    const originalStatus = gig.status;

    if (name && name.trim() !== gig.name) { updates.name = name.trim(); hasSubstantiveChanges = true; }
    if (type && type !== gig.type) { updates.type = type; hasSubstantiveChanges = true; }
    if (description && description.trim() !== gig.description) { updates.description = description.trim(); hasSubstantiveChanges = true; }
    if (rate !== undefined && parseFloat(rate) !== gig.rate) {
        if (isNaN(parseFloat(rate)) || parseFloat(rate) <=0) {
             if (req.files?.length) { for (const file of req.files) { try { await fs.unlink(file.path); } catch (e) { /* ignore */ }}}
             return res.status(400).json({message: "Rate must be a valid positive number."});
        }
        updates.rate = parseFloat(rate); hasSubstantiveChanges = true;
    }
    if (tags !== undefined) {
        const newTagsArray = typeof tags === 'string' ? tags.split(',').map(tag => tag.trim().toLowerCase()).filter(tag => tag && tag.length > 0) : [];
        const oldTagsArray = gig.tags || [];
        const sortedNew = [...newTagsArray].sort();
        const sortedOld = [...oldTagsArray].sort();
        if (sortedNew.length !== sortedOld.length || !sortedNew.every((val, index) => val === sortedOld[index])) {
            updates.tags = newTagsArray; // No substantive change for tags alone for status reset
        }
    }

    const originalImageUrlsOnRecord = [...gig.imageUrls];
    let finalImageUrlsForUpdate = [...originalImageUrlsOnRecord];
    let imagesWereActuallyModifiedInThisRequest = false;

    if (req.files && req.files.length > 0) {
        imagesWereActuallyModifiedInThisRequest = true;
        hasSubstantiveChanges = true;
        const newUploadedImagePaths = req.files.map(file => `/uploads/gig_images/${file.filename}`);
        finalImageUrlsForUpdate = newUploadedImagePaths;
        for (const oldUrl of originalImageUrlsOnRecord) {
            if (oldUrl && typeof oldUrl === 'string') {
                try { const filePath = path.join(__dirname, '..', oldUrl); await fs.unlink(filePath); }
                catch (err) { console.error(`Error deleting old image ${oldUrl} during replacement:`, err.message); }
            }
        }
    } else if (existingImageUrls !== undefined) {
        let urlsToKeep = [];
        if (typeof existingImageUrls === 'string' && existingImageUrls.trim() !== "") {
            try { urlsToKeep = JSON.parse(existingImageUrls); } catch (e) { urlsToKeep = []; console.error("Error parsing existingImageUrls string:", e); }
        } else if (Array.isArray(existingImageUrls)) {
            urlsToKeep = existingImageUrls;
        }
        urlsToKeep = urlsToKeep.filter(url => typeof url === 'string' && url.startsWith('/uploads/gig_images/'));

        const sortedUrlsToKeep = [...urlsToKeep].sort();
        const sortedOriginalUrls = [...originalImageUrlsOnRecord].sort();

        if (sortedUrlsToKeep.length !== sortedOriginalUrls.length || !sortedUrlsToKeep.every((val, idx) => val === sortedOriginalUrls[idx])) {
            imagesWereActuallyModifiedInThisRequest = true;
            hasSubstantiveChanges = true;
        }
        finalImageUrlsForUpdate = urlsToKeep;

        const imagesToDelete = originalImageUrlsOnRecord.filter(url => !urlsToKeep.includes(url));
        for (const urlToDelete of imagesToDelete) {
            if (urlToDelete && typeof urlToDelete === 'string') {
                try { const filePath = path.join(__dirname, '..', urlToDelete); await fs.unlink(filePath); }
                catch (err) { console.error(`Error deleting image ${urlToDelete} explicitly:`, err.message); }
            }
        }
    }

    if (imagesWereActuallyModifiedInThisRequest) {
        updates.imageUrls = finalImageUrlsForUpdate;
    }

    if (updates.imageUrls) {
        if (updates.imageUrls.length > 3) {
            const newlyUploadedPathsInFinal = (req.files || []).map(f => `/uploads/gig_images/${f.filename}`);
            const excessNewlyUploadedFiles = updates.imageUrls.slice(3).filter(url => newlyUploadedPathsInFinal.includes(url));
            updates.imageUrls = updates.imageUrls.slice(0, 3);
            for(const url of excessNewlyUploadedFiles){
                 try { await fs.unlink(path.join(__dirname, '..', url)); } catch(e) {/* ignore */}
            }
        }
        if (updates.imageUrls.length === 0) {
            if (req.files?.length) { for (const file of req.files) { try { await fs.unlink(file.path); } catch (e) { /* ignore */ }}}
            return res.status(400).json({ message: "A gig must have at least one image." });
        }
    }

    let finalNewStatus = originalStatus;
    if (Object.keys(updates).length > 0) {
        if (hasSubstantiveChanges) {
            if (originalStatus !== 'draft') {
                finalNewStatus = 'pending-approval';
            }
        }
        if (['denied', 'requires-changes'].includes(originalStatus)) {
            finalNewStatus = 'pending-approval';
        }
    }
    if (finalNewStatus !== originalStatus) {
        updates.status = finalNewStatus;
        if (finalNewStatus === 'pending-approval') { updates.adminReviewNotes = ''; }
    }
    if (Object.keys(updates).length === 0) { return res.json({ message: 'No changes detected. Gig not updated.', gig }); }

    const updatedGig = await Gig.findByIdAndUpdate( gigId, { $set: updates }, { new: true, runValidators: true })
        .populate('user', 'firstName lastName email profilePictureUrl');

    let responseMessage = 'Gig updated successfully.';
    if (updatedGig.status !== originalStatus && updatedGig.status === 'pending-approval') {
        responseMessage += ` Your changes have been submitted for admin approval.`;
    } else if (updatedGig.status !== originalStatus) {
        responseMessage += ` Status is now ${updatedGig.status.replace(/-/g, ' ')}.`;
    }
    res.json({ message: responseMessage, gig: updatedGig });
  } catch (error) {
    console.error('Error updating gig:', error);
    if (req.files && req.files.length > 0) {
        for (const file of req.files) { try { await fs.unlink(file.path); } catch (e) { console.error("Cleanup error on PUT fail:", e);}}
    }
    if (error instanceof multer.MulterError) { return res.status(400).json({ message: `File upload error: ${error.message}` }); }
    if (error.name === 'CastError') { return res.status(400).json({ message: 'Invalid Gig ID format.' }); }
    if (error.name === 'ValidationError') { return res.status(400).json({ message: "Validation Error", errors: error.errors });}
    next(error);
  }
});

router.delete('/:id', auth, async (req, res, next) => {
  try {
    const gig = await Gig.findById(req.params.id);
    if (!gig) { return res.status(404).json({ message: 'Gig not found.' }); }
    if (!gig.user.equals(req.user._id) && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Forbidden: You are not authorized to delete this gig.' });
    }
    if (gig.imageUrls && gig.imageUrls.length > 0) {
        for (const imageUrl of gig.imageUrls) {
            if (imageUrl && typeof imageUrl === 'string' && imageUrl.startsWith('/uploads/gig_images/')) {
                try {
                    const filePath = path.join(__dirname, '..', imageUrl);
                    await fs.unlink(filePath);
                } catch (err) { console.error(`Failed to delete image file ${imageUrl} during gig deletion:`, err.message); }
            }
        }
    }
    await Gig.findByIdAndDelete(req.params.id);
    res.json({ message: 'Gig deleted successfully.' });
  } catch (error) {
    console.error("Error deleting gig:", error);
    if (error.name === 'CastError') { return res.status(400).json({ message: 'Invalid Gig ID format.' }); }
    next(error);
  }
});

// =============================================
// ADMIN-SPECIFIC GIG MANAGEMENT ROUTES
// =============================================
router.get('/admin/all', auth, adminAuth, async (req, res, next) => {
    try {
        const { status } = req.query;
        const query = {};
        if (status && status !== 'all' && status.trim() !== '') {
            if (Gig.schema.path('status').enumValues.includes(status)) { query.status = status; }
            else { console.warn(`Admin: Unknown status query for all gigs: ${status}`); }
        }
        const gigs = await Gig.find(query)
            .populate('user', 'firstName lastName email username')
            .sort({ createdAt: -1 }).lean();
        res.json({ gigs });
    } catch (error) {
        console.error("Admin: Error fetching all gigs:", error);
        next(error);
    }
});

router.get('/admin/details/:id', auth, adminAuth, async (req, res, next) => {
    try {
        const gig = await Gig.findById(req.params.id)
            .populate('user', 'firstName lastName email profilePictureUrl username description skills course tagline overallRating totalReviews ordersCompleted isOnline status lastActiveAt avgResponseTime');
        if (!gig) { return res.status(404).json({ message: 'Gig not found' }); }
        res.json(gig);
    } catch (error) {
        console.error("Admin: Error fetching gig details:", error);
        if (error.name === 'CastError') { return res.status(400).json({ message: 'Invalid Gig ID format.' });}
        next(error);
    }
});

router.put('/admin/status/:id', auth, adminAuth, async (req, res, next) => {
    try {
        const { status, adminReviewNotes } = req.body;
        const gigId = req.params.id;
        const validStatuses = Gig.schema.path('status').enumValues;

        if (!status || !validStatuses.includes(status)) {
            return res.status(400).json({ message: 'Invalid status provided.' });
        }

        // 1. Fetch the gig to get its current state for comparison and notification data
        const gigForNotificationData = await Gig.findById(gigId)
            .populate('user', '_id firstName name'); // Populate user fields needed for notifications

        if (!gigForNotificationData) {
            return res.status(404).json({ message: 'Gig not found.' });
        }

        const oldStatus = gigForNotificationData.status;
        const originalTaskerUser = gigForNotificationData.user; // User object for notifications
        const originalGigName = gigForNotificationData.name; // Gig name for notifications

        // 2. Prepare the update payload
        const updateFields = { status: status };
        if (adminReviewNotes !== undefined) {
            updateFields.adminReviewNotes = adminReviewNotes.trim();
        } else if (status === 'active' && oldStatus !== 'active') {
            // Clear notes on approval if not explicitly provided and status changes to active
            updateFields.adminReviewNotes = '';
        }

        // 3. Perform the update using findByIdAndUpdate to only modify specified fields
        const updatedGigAfterSave = await Gig.findByIdAndUpdate(
            gigId,
            { $set: updateFields },
            { new: true, runValidators: true }
        ).populate('user', 'firstName lastName email profilePictureUrl username'); // Populate for the final response

        if (!updatedGigAfterSave) {
            // Should not happen if gigForNotificationData was found, but as a safeguard
            return res.status(404).json({ message: 'Gig could not be updated or was not found after update attempt.' });
        }

        console.log(`ADMIN ACTION: Gig ${updatedGigAfterSave._id} status changed from ${oldStatus} to ${updatedGigAfterSave.status}. Notes: "${updatedGigAfterSave.adminReviewNotes || ''}"`);

        // 4. Notification Logic (uses data from gigForNotificationData and updatedGigAfterSave)
        let notifType = '';
        let notifTitle = '';
        let notifMessage = '';

        // Ensure originalTaskerUser exists before trying to send notifications
        if (originalTaskerUser && originalTaskerUser._id) {
            const taskerFirstName = originalTaskerUser.firstName || 'Tasker';

            if (updatedGigAfterSave.status === 'active' && oldStatus !== 'active') {
                notifType = 'gig_approved';
                notifTitle = 'Gig Approved!';
                notifMessage = `Congratulations, ${taskerFirstName}! Your gig "${originalGigName}" has been approved and is now active.`;
            } else if (updatedGigAfterSave.status === 'denied' && oldStatus !== 'denied') {
                notifType = 'gig_denied';
                notifTitle = 'Gig Denied';
                notifMessage = `Hi ${taskerFirstName}, your gig "${originalGigName}" was denied. ${updatedGigAfterSave.adminReviewNotes ? 'Reason: ' + updatedGigAfterSave.adminReviewNotes : 'Please check your gig details or contact support.'}`;
            } else if (updatedGigAfterSave.status === 'requires-changes' && oldStatus !== 'requires-changes') {
                notifType = 'gig_requires_changes';
                notifTitle = 'Gig Requires Changes';
                notifMessage = `Hi ${taskerFirstName}, your gig "${originalGigName}" requires changes. ${updatedGigAfterSave.adminReviewNotes ? 'Admin notes: ' + updatedGigAfterSave.adminReviewNotes : 'Please review and resubmit.'}`;
            }
            if (notifType && notifTitle) {
                console.log(`[NOTIFICATION] Creating notification for user ${originalTaskerUser._id} (${originalTaskerUser.firstName || 'Unknown'}) - Type: ${notifType}, Title: ${notifTitle}`);
                
                const createdNotification = await createNotification(
                    originalTaskerUser._id.toString(),
                    notifType,
                    notifTitle,
                    notifMessage,
                    `/tasker-gigs.html`, 
                    updatedGigAfterSave._id
                );
                
                if (createdNotification) {
                    console.log(`[NOTIFICATION] Database notification created successfully for user ${originalTaskerUser._id}, notification ID: ${createdNotification._id}`);
                } else {
                    console.error(`[NOTIFICATION] Failed to create database notification for user ${originalTaskerUser._id}`);
                }

                const wsClients = req.app.locals.wsClients;
                console.log(`[WEBSOCKET] Checking WebSocket clients for notification. Total clients: ${wsClients ? wsClients.size : 'N/A'}`);
                console.log(`[WEBSOCKET] Available client IDs: ${wsClients ? Array.from(wsClients.keys()).join(', ') : 'None'}`);
                
                if (wsClients) {
                    const targetUserId = originalTaskerUser._id.toString();
                    const taskerSocket = wsClients.get(targetUserId);
                    console.log(`[WEBSOCKET] Looking for socket for user ${targetUserId}. Socket found: ${!!taskerSocket}, Socket ready: ${taskerSocket && taskerSocket.readyState === WebSocket.OPEN}`);
                    
                    if (taskerSocket && taskerSocket.readyState === WebSocket.OPEN) {
                        try {
                            const wsPayload = {
                                type: notifType,
                                message: notifMessage,
                                payload: {
                                    gigId: updatedGigAfterSave._id,
                                    gigName: originalGigName,
                                    newStatus: updatedGigAfterSave.status,
                                    adminNotes: updatedGigAfterSave.adminReviewNotes,
                                    link: `/tasker-gigs.html`
                                }
                            };
                            taskerSocket.send(JSON.stringify(wsPayload));
                            console.log(`[WEBSOCKET] Sent WebSocket notification type ${notifType} to tasker ${targetUserId}`);
                        } catch (wsError) {
                            console.error(`[WEBSOCKET] Error sending WebSocket message to user ${targetUserId}:`, wsError);
                        }
                    } else {
                        console.log(`[WEBSOCKET] Tasker ${targetUserId} not connected for real-time update for gig status change.`);
                    }
                } else {
                    console.warn('[WEBSOCKET] wsClients not available on req.app.locals');
                }
            }
        } else {
            console.warn(`Admin Action: Gig ${updatedGigAfterSave._id} status changed, but no original tasker user associated for notification.`);
        }

        res.json({ message: `Gig status updated from "${oldStatus}" to "${updatedGigAfterSave.status}".`, gig: updatedGigAfterSave });
    } catch (error) {
        console.error("Admin: Error updating gig status:", error);
        if (error.name === 'CastError') { return res.status(400).json({ message: 'Invalid Gig ID format.' }); }
        if (error.name === 'ValidationError') { return res.status(400).json({ message: "Validation Error", errors: error.errors });}
        next(error);
    }
});

// Route for searching gigs
router.get('/search', async (req, res, next) => {
    try {
        const searchQuery = req.query.query;

        if (!searchQuery || searchQuery.trim() === "") {
            // If no query, return empty results, consistent with frontend expectation
            return res.json({ gigs: [] });
        }

        // Escape special characters for regex
        const escapedSearchQuery = searchQuery.trim().replace(/[-\/\\\\^$*+?.()|[\\]{}]/g, '\\\\$&');
        const regex = new RegExp(escapedSearchQuery, 'i'); // 'i' for case-insensitive

        const gigs = await Gig.find({
            status: 'active', // Only search active gigs
            $or: [
                { name: { $regex: regex } },
                { description: { $regex: regex } },
                { tags: { $regex: regex } }, // Matches if any tag in the array matches
                { type: { $regex: regex } }
            ]
        })
        .populate('user', 'firstName lastName username profilePictureUrl overallRating totalReviews _id')
        .sort({ createdAt: -1 }) // Sort by newest first
        .lean(); // Use .lean() for better performance

        res.json({ gigs });

    } catch (error) {
        console.error("Error in /api/services/search:", error);
        next(error); // Pass to global error handler
    }
});

module.exports = router;