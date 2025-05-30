// routes/orders.js
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Order = require('../models/Order');
const Gig = require('../models/Gig');
const User = require('../models/User');

// @route   POST api/orders
// @desc    Create a new order by a client
// @access  Private (Clients/Buyers)
router.post('/', auth, async (req, res) => {
    const { gigId, requirements, expectedDeliveryDate } = req.body;
    const clientId = req.user.id;

    try {
        const clientUser = await User.findById(clientId);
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
        if (!taskerId) {
            return res.status(500).json({ msg: 'Gig is not associated with a tasker.' });
        }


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
            status: 'pending_acceptance',
            // Denormalized fields from Order model if directly set:
            // service: order.service || gig.name, (Handled in transformation)
            // categoryType: order.categoryType || gig.type, (Handled in transformation)
        });

        const order = await newOrder.save();
        res.status(201).json(order);

    } catch (err) {
        console.error('Error creating order:', err.message, err.stack);
        if (err.name === 'ValidationError') {
            return res.status(400).json({ msg: 'Validation Error', errors: err.errors });
        }
        res.status(500).send('Server Error');
    }
});

// @route   GET api/orders/client
// @desc    Get all orders for the logged-in client, with optional status filtering
// @access  Private
router.get('/client', auth, async (req, res) => {
    try {
        const query = { client: req.user.id };
        const { status } = req.query;

        if (status && status !== 'all') {
            if (Order.schema.path('status').enumValues.includes(status)) {
                query.status = status;
            } else {
                console.warn(`Invalid status query parameter for client: ${status}. Fetching all client orders.`);
            }
        }

        const orders = await Order.find(query)
            .populate('tasker', 'firstName lastName email phone profilePictureUrl')
            .populate('gig', 'name type imageUrl')
            .sort({ orderDate: -1 });

        const transformedOrders = orders.map(order => {
            const taskerInfo = order.tasker || {};
            const gigInfo = order.gig || {};
            return {
                id: order._id,
                status: order.status,
                serviceName: gigInfo.name || order.service || 'N/A',
                totalAmount: order.price,
                categoryType: gigInfo.type || order.categoryType || 'N/A',
                paymentMethod: order.paymentMethod || 'N/A',
                tasker: {
                    id: taskerInfo._id,
                    name: taskerInfo.firstName && taskerInfo.lastName ? `${taskerInfo.firstName} ${taskerInfo.lastName}` : 'Tasker N/A',
                    phone: taskerInfo.phone || 'N/A',
                    profilePictureUrl: taskerInfo.profilePictureUrl || 'img/default-avatar.png',
                },
                bookingDate: order.orderDate,
                expectedDeliveryDate: order.expectedDeliveryDate,
                hoursWorked: order.hoursWorked || 0,
                ratePerHour: order.ratePerHour || 0,
                otherExpenses: order.otherExpenses || 0,
                isJobConfirmedByClient: order.status === 'completed',
                requirements: order.requirements,
            };
        });
        res.json(transformedOrders);
    } catch (err) {
        console.error('Error fetching client orders:', err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/orders/tasker
// @desc    Get all orders for the logged-in tasker, with optional status filtering
// @access  Private
router.get('/tasker', auth, async (req, res) => {
    try {
        const query = { tasker: req.user.id };
        const { status } = req.query;
        
        if (status && status !== 'all') {
            if (status === 'active') {
                query.status = { $in: ['accepted', 'in_progress', 'submitted_for_review', 'revision_requested'] };
            } else if (status === 'pending') {
                query.status = 'pending_acceptance';
            } else if (status === 'cancelled') { // Tasker sees all types of cancellations affecting them
                query.status = { $in: ['cancelled_by_tasker', 'declined_by_tasker', 'cancelled_by_client'] };
            } else if (Order.schema.path('status').enumValues.includes(status)) {
                query.status = status;
            } else {
                console.warn(`Invalid status query parameter for tasker: ${status}. Fetching all tasker orders.`);
            }
        }

        const orders = await Order.find(query)
            .populate('client', 'firstName lastName email phone profilePictureUrl')
            .populate('gig', 'name type imageUrl')
            .sort({ orderDate: -1 });

        const transformedOrders = orders.map(order => {
            const clientInfo = order.client || {};
            const gigInfo = order.gig || {};
            const loggedInTaskerDetails = {
                name: req.user.firstName && req.user.lastName ? `${req.user.firstName} ${req.user.lastName}` : 'My Service',
            };

            return {
                id: order._id,
                status: order.status,
                serviceName: gigInfo.name || order.service || 'N/A',
                totalAmount: order.price,
                categoryType: gigInfo.type || order.categoryType || 'N/A',
                paymentMethod: order.paymentMethod || 'N/A',
                client: { // For tasker's view, this is the customer
                    id: clientInfo._id,
                    name: clientInfo.firstName && clientInfo.lastName ? `${clientInfo.firstName} ${clientInfo.lastName}` : 'Client N/A',
                    phone: clientInfo.phone || 'N/A',
                    profilePictureUrl: clientInfo.profilePictureUrl || 'img/default-avatar.png',
                },
                loggedInTaskerAsProvider: loggedInTaskerDetails, // For invoice modal where tasker is provider
                bookingDate: order.orderDate,
                expectedDeliveryDate: order.expectedDeliveryDate,
                hoursWorked: order.hoursWorked || 0,
                ratePerHour: order.ratePerHour || 0,
                otherExpenses: order.otherExpenses || 0,
                requirements: order.requirements,
                // If tasker actions require more specific data from the order, add it here
            };
        });

        res.json(transformedOrders);
    } catch (err) {
        console.error('Error fetching tasker orders:', err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/orders/:orderId
// @desc    Get a specific order by ID
// @access  Private (Client or Tasker involved, or Admin)
router.get('/:orderId', auth, async (req, res) => {
    try {
        const order = await Order.findById(req.params.orderId)
            .populate('client', 'firstName lastName email phone buyerCategory studentIdUrl profilePictureUrl')
            .populate('tasker', 'firstName lastName email phone taskerType studentIdUrl profilePictureUrl')
            .populate('gig');

        if (!order) {
            return res.status(404).json({ msg: 'Order not found' });
        }

        if (order.client._id.toString() !== req.user.id &&
            order.tasker._id.toString() !== req.user.id &&
            req.user.role !== 'admin') {
            return res.status(403).json({ msg: 'User not authorized to view this order' });
        }
        // Consider transforming this single order for consistency if frontend expects it
        res.json(order);
    } catch (err) {
        console.error('Error fetching single order:', err.message);
        if (err.kind === 'ObjectId') {
            return res.status(404).json({ msg: 'Order not found (invalid ID format)' });
        }
        res.status(500).send('Server Error');
    }
});

// @route   PUT api/orders/:orderId/status
// @desc    Update order status (handles both client and tasker actions)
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
        const currentStatus = order.status;

        // Tasker actions
        if (order.tasker.toString() === userId) {
            if (status === 'accepted' && currentStatus === 'pending_acceptance') {
                updateFields.status = status;
                updateFields.acceptedDate = Date.now();
                if (expectedDeliveryDate) updateFields.expectedDeliveryDate = expectedDeliveryDate;
                validTransition = true;
            } else if (status === 'declined_by_tasker' && currentStatus === 'pending_acceptance') {
                updateFields.status = status;
                updateFields.cancellationReason = cancellationReason || 'Declined by tasker.';
                validTransition = true;
            } else if (status === 'in_progress' && currentStatus === 'accepted') { // Tasker starts job
                updateFields.status = status;
                // updateFields.jobStartDate = Date.now(); // Optional field
                validTransition = true;
            } else if (status === 'submitted_for_review' && ['in_progress', 'revision_requested'].includes(currentStatus)) { // Tasker completes service
                updateFields.status = status;
                updateFields.submittedDate = Date.now();
                validTransition = true;
            } else if (status === 'cancelled_by_tasker' && ['pending_acceptance', 'accepted', 'in_progress'].includes(currentStatus)) {
                updateFields.status = status;
                updateFields.cancellationReason = cancellationReason || 'Cancelled by tasker.';
                validTransition = true;
            }
        }
        // Client actions
        else if (order.client.toString() === userId) {
            if (status === 'completed' && currentStatus === 'submitted_for_review') { // Client confirms job
                updateFields.status = status;
                updateFields.completionDate = Date.now();
                // updateFields.clientConfirmedAt = Date.now(); // If you add this field to Order model
                validTransition = true;
            } else if (status === 'revision_requested' && currentStatus === 'submitted_for_review') {
                updateFields.status = status;
                validTransition = true;
            } else if (status === 'cancelled_by_client' && ['pending_acceptance', 'accepted'].includes(currentStatus)) {
                updateFields.status = status;
                updateFields.cancellationReason = cancellationReason || 'Cancelled by client.';
                validTransition = true;
            }
        }
        // Admin actions
        else if (userRole === 'admin') {
            if (Order.schema.path('status').enumValues.includes(status)) {
                 updateFields.status = status;
                 validTransition = true;
            }
        }

        if (!validTransition) {
            return res.status(403).json({ msg: `User not authorized or invalid status transition from '${currentStatus}' to '${status}'.` });
        }

        const updatedOrder = await Order.findByIdAndUpdate(
            req.params.orderId,
            { $set: updateFields },
            { new: true }
        ).populate('client', 'firstName email').populate('tasker', 'firstName email'); // Populate for immediate use if needed

        // TODO: Notification logic here
        res.json(updatedOrder);

    } catch (err) {
        console.error('Error updating order status:', err.message);
        if (err.kind === 'ObjectId') {
            return res.status(404).json({ msg: 'Order not found (invalid ID format)' });
        }
        res.status(500).send('Server Error');
    }
});

// @route   POST api/orders/:orderId/review
// @desc    Submit a review for a completed order
// @access  Private
router.post('/:orderId/review', auth, async (req, res) => {
    const { rating, comment, reviewFor } = req.body;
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