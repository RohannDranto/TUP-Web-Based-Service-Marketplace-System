const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth'); // Assuming you have authentication middleware
const Report = require('../models/Report'); // Import the Report model

// GET all reports
router.get('/', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. Admin only.' });
        }
        const reports = await Report.find()
            .populate('reportedUser', 'firstName lastName email role buyerCategory taskerType')
            .populate('reporter', 'firstName lastName email role buyerCategory taskerType')
            .sort({ dateReported: -1 });
        res.json(reports || []);
    } catch (error) {
        console.error('Error fetching reports:', error);
        res.status(500).json({ message: 'Error fetching reports' });
    }
});

// GET a specific report by ID
router.get('/:id', auth, async (req, res) => {
    try {
        const report = await Report.findById(req.params.id)
            .populate('reportedUser', 'firstName lastName') // Populate reportedUser
            .populate('reporter', 'firstName lastName');    // Populate reporter
        if (!report) {
            return res.status(404).json({ message: 'Report not found' });
        }
        res.json(report);
    } catch (error) {
        console.error('Error fetching report:', error);
        res.status(500).json({ message: 'Error fetching report' });
    }
});

module.exports = router;