const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const Gig = require('../models/Gig');

// Multer config for gig images
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, '../uploads/gig_images')); // **Corrected Destination**
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({
    storage: storage,
    limits: {fileSize: 5 * 1024 * 1024}, // 5MB
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        if (extname && mimetype) {
            return cb(null, true);
        }
        cb(new Error('Only .jpg, .jpeg, .png files are allowed!'));
    }
});

// GET /api/services/all - Get all gigs (for buyers)
router.get('/all', async (req, res) => {
    try {
        const gigs = await Gig.find({}).sort({createdAt: -1});
        res.json({gigs});
    } catch (error) {
        res.status(500).json({message: 'Error fetching gigs'});
    }
});

// GET /api/services - Get all gigs for the current user
router.get('/', auth, async (req, res) => {
    try {
        const gigs = await Gig.find({user: req.user._id}).sort({createdAt: -1});
        res.json({gigs});
    } catch (error) {
        res.status(500).json({message: 'Error fetching gigs'});
    }
});

// POST /api/services - Create a new gig
router.post('/', auth, upload.single('image'), async (req, res) => {
    try {
        const {type, name, rate, description} = req.body;
        if (!type || !name || !rate || !description) {
            return res.status(400).json({message: 'All fields except image are required.'});
        }

        // Use req.file to get file information
        let imageUrls = []; // Initialize array

        if (req.file) { // **Check if a file was uploaded**
           const imagePath = `/uploads/gig_images/${req.file.filename}`; //Create url path for img
           imageUrls = [imagePath]; // set imageUrls value to the path
        }

        const gig = new Gig({
            user: req.user._id,
            type,
            name,
            rate,
            description,
            imageUrls: imageUrls //**Important: Set value to Image Urls**
        });

        await gig.save();
        res.status(201).json({message: 'Gig created successfully', gig});
    } catch (error) {
        console.error('Error creating gig:', error);
        res.status(500).json({message: 'Error creating gig', error: error.message});
    }
});

// PUT /api/services/:id - Edit a gig (only owner)
router.put('/:id', auth, upload.single('image'), async (req, res) => {
    try {
        const gig = await Gig.findById(req.params.id);
        if (!gig) return res.status(404).json({message: 'Gig not found'});
        if (!gig.user.equals(req.user._id)) return res.status(403).json({message: 'Not authorized'});
        const {type, name, rate, description} = req.body;
        if (type) gig.type = type;
        if (name) gig.name = name;
        if (rate) gig.rate = rate;
        if (description) gig.description = description;

        if (req.file) {
            gig.imageUrls = [`/uploads/gig_images/${req.file.filename}`];
        } //Make sure the image URL is set here

        await gig.save();
        res.json({message: 'Gig updated successfully', gig});
    } catch (error) {
        res.status(500).json({message: 'Error updating gig'});
    }
});

// DELETE /api/services/:id - Delete a gig (only owner)
router.delete('/:id', auth, async (req, res) => {
    try {
        const gig = await Gig.findById(req.params.id);
        if (!gig) return res.status(404).json({message: 'Gig not found'});
        if (!gig.user.equals(req.user._id)) return res.status(403).json({message: 'Not authorized'});
        await gig.deleteOne();
        res.json({message: 'Gig deleted successfully'});
    } catch (error) {
        res.status(500).json({message: 'Error deleting gig'});
    }
});

// GET /api/services/admin/all - Get all gigs (for admins)
router.get('/admin/all', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({message: 'Not authorized. Admin only.'});
        }

        let query = {};
        if (req.query.status) {
            query.status = req.query.status;
        }

        const gigs = await Gig.find(query)
            .populate('user', 'firstName lastName email')
            .sort({createdAt: -1});

        res.json({gigs});
    } catch (error) {
        console.error('Error fetching gigs for admin:', error);
        res.status(500).json({message: 'Error fetching gigs'});
    }
});

// GET /api/services/admin/details/:id - Get details of a specific gig (for admins)
router.get('/admin/details/:id', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({message: 'Not authorized. Admin only.'});
        }

        const gigId = req.params.id;

        // Fetch the gig by ID and populate the user details
        const gig = await Gig.findById(gigId).populate('user', 'firstName lastName email');

        if (!gig) {
            return res.status(404).json({message: 'Gig not found'});
        }

        res.json(gig);
    } catch (error) {
        console.error('Error fetching gig details for admin:', error);
        res.status(500).json({message: 'Error fetching gig details'});
    }
});

// PUT /api/services/admin/status/:id - Update gig status (for admins)
router.put('/admin/status/:id', auth, async (req, res) => {
    try {
        console.log("PUT /admin/status/:id called");
        if (req.user.role !== 'admin') {
            console.log("Not an admin");
            return res.status(403).json({message: 'Not authorized. Admin only.'});
        }

        const gigId = req.params.id;
        const {status} = req.body;

        console.log("Gig ID:", gigId);
        console.log("New Status:", status);

        if (!status) {
            console.log("Status is required");
            return res.status(400).json({message: 'Status is required'});
        }

        const gig = await Gig.findById(gigId);
        console.log("Gig found:", gig);

        if (!gig) {
            console.log("Gig not found");
            return res.status(404).json({message: 'Gig not found'});
        }

        gig.status = status;
        await gig.save();
        console.log("Gig saved successfully");

        res.json({message: 'Gig status updated successfully', gig});
    } catch (error) {
        console.error('Error updating gig status:', error);
        res.status(500).json({message: 'Error updating gig status'});
    }
});

module.exports = router;