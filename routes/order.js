// routes/orders.js
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth'); // Your authentication middleware
const Order = require('../models/Order');
const Gig = require('../models/Gig');
const User = require('../models/User');

// @route   POST api/orders
// @desc    Create a new order
// @access  Private (Clients/Buyers)
router.post('/', auth, async (req, res) => {
    const { gigId, requirements, expectedDeliveryDate } = req.body;
    const clientId = req.user.id;

    try {
        const clientUser = await User.findById(clientId); // req.user is already the user document
        if (!clientUser || (clientUser.role !== 'buyer' && clientUser.role !== 'both')) {
            return res.status(403).json({ msg: 'Only buyers can create orders.' });
        }
        if (clientUser.status !== 'active' || !clientUser.isVerified) {
            return res.status(403).json({ msg: 'Your account must be active and verified to place orders.' });
        }

        const gig = await Gig.findById(gigId);
        if (!gig) {
            return res.status(404).json({ msg: 'Service/Gig not found' });
        }

        const taskerId = gig.user;

        if (taskerId.toString() === clientId.toString()) {
            return res.status(400).json({ msg: 'You cannot order your own service/gig.' });
        }

        const newOrder = new Order({
            client: clientId,
            tasker: taskerId,
            gig: gigId,
            price: gig.rate,
            requirements,
            expectedDeliveryDate,
            status: 'pending_acceptance'
        });

        const order = await newOrder.save();
        res.status(201).json(order);

    } catch (err) {
        console.error('Error creating order:', err.message);
        if (err.name === 'ValidationError') {
            return res.status(400).json({ msg: 'Validation Error', errors: err.errors });
        }
        res.status(500).send('Server Error');
    }
});

// @route   GET api/orders/client
// @desc    Get all orders for the logged-in client
// @access  Private
router.get('/client', auth, async (req, res) => {
    try {
        const orders = await Order.find({ client: req.user.id })
            .populate('tasker', 'firstName lastName email taskerType')
            .populate('gig', 'name type imageUrl')
            .sort({ orderDate: -1 });
        res.json(orders);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/orders/tasker
// @desc    Get all orders for the logged-in tasker
// @access  Private
router.get('/tasker', auth, async (req, res) => {
    try {
        const orders = await Order.find({ tasker: req.user.id })
            .populate('client', 'firstName lastName email buyerCategory')
            .populate('gig', 'name type imageUrl')
            .sort({ orderDate: -1 });
        res.json(orders);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/orders/:orderId
// @desc    Get a specific order by ID
// @access  Private (Client or Tasker involved, or Admin)
router.get('/:orderId', auth, async (req, res) => {
    try {
        const order = await Order.findById(req.params.orderId)
            .populate('client', 'firstName lastName email phone buyerCategory studentIdUrl')
            .populate('tasker', 'firstName lastName email phone taskerType studentIdUrl')
            .populate('gig');

        if (!order) {
            return res.status(404).json({ msg: 'Order not found' });
        }

        if (order.client._id.toString() !== req.user.id &&
            order.tasker._id.toString() !== req.user.id &&
            req.user.role !== 'admin') {
            return res.status(403).json({ msg: 'User not authorized to view this order' });
        }

        res.json(order);
    } catch (err) {
        console.error(err.message);
        if (err.kind === 'ObjectId') {
            return res.status(404).json({ msg: 'Order not found' });
        }
        res.status(500).send('Server Error');
    }
});

// @route   PUT api/orders/:orderId/status
// @desc    Update order status
// @access  Private
router.put('/:orderId/status', auth, async (req, res) => {
    const { status, cancellationReason, expectedDeliveryDate } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    try {
        const order = await Order.findById(req.params.orderId);
        if (!order) {
            return res.status(404).json({ msg: 'Order not found' });
        }

        const updateFields = {};
        let validTransition = false;

        // Tasker actions
        if (order.tasker.toString() === userId) {
            if (status === 'accepted' && order.status === 'pending_acceptance') {
                updateFields.status = status;
                updateFields.acceptedDate = Date.now();
                if(expectedDeliveryDate) updateFields.expectedDeliveryDate = expectedDeliveryDate;
                validTransition = true;
            } else if (status === 'declined_by_tasker' && order.status === 'pending_acceptance') {
                updateFields.status = status;
                updateFields.cancellationReason = cancellationReason || 'Declined by tasker.';
                validTransition = true;
            } else if (status === 'in_progress' && order.status === 'accepted') {
                updateFields.status = status;
                validTransition = true;
            } else if (status === 'submitted_for_review' && ['in_progress', 'revision_requested'].includes(order.status)) {
                updateFields.status = status;
                updateFields.submittedDate = Date.now();
                validTransition = true;
            } else if (status === 'cancelled_by_tasker' && ['pending_acceptance', 'accepted', 'in_progress'].includes(order.status)) {
                updateFields.status = status;
                updateFields.cancellationReason = cancellationReason || 'Cancelled by tasker.';
                validTransition = true;
            }
        }
        // Client actions
        else if (order.client.toString() === userId) {
            if (status === 'completed' && order.status === 'submitted_for_review') {
                updateFields.status = status;
                updateFields.completionDate = Date.now();
                validTransition = true;
            } else if (status === 'revision_requested' && order.status === 'submitted_for_review') {
                updateFields.status = status;
                // You might want to add a field for revision comments
                validTransition = true;
            } else if (status === 'cancelled_by_client' && ['pending_acceptance', 'accepted'].includes(order.status)) {
                updateFields.status = status;
                updateFields.cancellationReason = cancellationReason || 'Cancelled by client.';
                validTransition = true;
            }
        }
        // Admin actions (can override)
        else if (userRole === 'admin') {
            if (Object.values(Order.schema.path('status').enumValues).includes(status)) {
                 updateFields.status = status;
                 // Admin might set other fields directly if needed
                 validTransition = true;
            }
        }

        if (!validTransition) {
            return res.status(403).json({ msg: 'User not authorized or invalid status transition' });
        }

        const updatedOrder = await Order.findByIdAndUpdate(
            req.params.orderId,
            { $set: updateFields },
            { new: true }
        ).populate('client', 'firstName email').populate('tasker', 'firstName email');

        // TODO: Notification logic
        res.json(updatedOrder);

    } catch (err) {
        console.error('Error updating order status:', err.message);
        res.status(500).send('Server Error');
    }
});

// @route   POST api/orders/:orderId/review
// @desc    Submit a review for a completed order
// @access  Private
router.post('/:orderId/review', auth, async (req, res) => {
    const { rating, comment, reviewFor } = req.body; // reviewFor: 'tasker' or 'client'
    const userId = req.user.id;

    try {
        const order = await Order.findById(req.params.orderId);
        if (!order) return res.status(404).json({ msg: 'Order not found' });
        if (order.status !== 'completed') return res.status(400).json({ msg: 'Order must be completed to leave a review.' });

        const reviewData = { rating: parseInt(rating), comment, date: Date.now() };

        if (reviewFor === 'tasker' && order.client.toString() === userId) {
            if (order.taskerReview && order.taskerReview.comment) return res.status(400).json({ msg: 'Tasker already reviewed for this order.' });
            order.taskerReview = reviewData;
        } else if (reviewFor === 'client' && order.tasker.toString() === userId) {
            if (order.clientReview && order.clientReview.comment) return res.status(400).json({ msg: 'Client already reviewed for this order.' });
            order.clientReview = reviewData;
        } else {
            return res.status(403).json({ msg: 'Not authorized or invalid review target.' });
        }

        await order.save();
        // TODO: Update average rating for Gig or User
        res.json({ msg: 'Review submitted successfully', order });

    } catch (err) {
        console.error('Error submitting review:', err.message);
        if (err.name === 'ValidationError') {
            return res.status(400).json({ msg: 'Validation error for review', errors: err.errors });
        }
        res.status(500).send('Server Error');
    }
});

module.exports = router;