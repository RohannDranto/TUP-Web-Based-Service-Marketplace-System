const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const Gig = require('../models/Gig');

// Multer config for gig images
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/gig_images');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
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
    const gigs = await Gig.find({}).sort({ createdAt: -1 });
    res.json({ gigs });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching gigs' });
  }
});

// GET /api/services - Get all gigs for the current user
router.get('/', auth, async (req, res) => {
  try {
    const gigs = await Gig.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ gigs });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching gigs' });
  }
});

// POST /api/services - Create a new gig
router.post('/', auth, upload.single('image'), async (req, res) => {
  try {
    const { type, name, rate, description } = req.body;
    if (!type || !name || !rate || !description) {
      return res.status(400).json({ message: 'All fields except image are required.' });
    }
    const gig = new Gig({
      user: req.user._id,
      type,
      name,
      rate,
      description,
      imageUrl: req.file ? `/uploads/gig_images/${req.file.filename}` : undefined
    });
    await gig.save();
    res.status(201).json({ message: 'Gig created successfully', gig });
  } catch (error) {
    console.error('Error creating gig:', error);
    res.status(500).json({ message: 'Error creating gig' });
  }
});

// PUT /api/services/:id - Edit a gig (only owner)
router.put('/:id', auth, upload.single('image'), async (req, res) => {
  try {
    const gig = await Gig.findById(req.params.id);
    if (!gig) return res.status(404).json({ message: 'Gig not found' });
    if (!gig.user.equals(req.user._id)) return res.status(403).json({ message: 'Not authorized' });
    const { type, name, rate, description } = req.body;
    if (type) gig.type = type;
    if (name) gig.name = name;
    if (rate) gig.rate = rate;
    if (description) gig.description = description;
    if (req.file) gig.imageUrl = `/uploads/gig_images/${req.file.filename}`;
    await gig.save();
    res.json({ message: 'Gig updated successfully', gig });
  } catch (error) {
    res.status(500).json({ message: 'Error updating gig' });
  }
});

// DELETE /api/services/:id - Delete a gig (only owner)
router.delete('/:id', auth, async (req, res) => {
  try {
    const gig = await Gig.findById(req.params.id);
    if (!gig) return res.status(404).json({ message: 'Gig not found' });
    if (!gig.user.equals(req.user._id)) return res.status(403).json({ message: 'Not authorized' });
    await gig.deleteOne();
    res.json({ message: 'Gig deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting gig' });
  }
});

module.exports = router;