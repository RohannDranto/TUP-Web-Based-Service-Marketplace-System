// tup-web-based-service-marketplace/routes/orderRoutes.js
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Order = require('../models/Order');
const Gig = require('../models/Gig'); // Make sure Gig model is imported for stats
const User = require('../models/User'); // May be needed for populating buyer/tasker details

// =============================================
// BUYER ROUTES FOR ORDERS
// =============================================

// POST /api/orders - Buyer: Create a new order (initiate purchase)
router.post('/', auth, async (req, res, next) => {
    try {
        const { gigId, requirements, price, deliveryTime } = req.body; // deliveryTime might come from Gig or package

        const gig = await Gig.findById(gigId);
        if (!gig || gig.status !== 'active') {
            return res.status(404).json({ message: 'Gig not found or is not active.' });
        }

        if (gig.user.equals(req.user._id)) {
            return res.status(400).json({ message: "You cannot order your own gig." });
        }

        const order = new Order({
            gig: gigId,
            buyer: req.user._id,
            tasker: gig.user, // Tasker is the owner of the gig
            price: price || gig.rate, // Use provided price or gig's base rate
            requirements,
            status: 'pending', // Initial status, tasker needs to accept
            // deliveryTime: deliveryTime || gig.deliveryTime, // If gigs have default delivery times
            // paymentStatus: 'pending' // if you have a payment flow
        });

        await order.save();
        const populatedOrder = await Order.findById(order._id)
            .populate('gig', 'name imageUrls user')
            .populate('buyer', 'firstName lastName email')
            .populate('tasker', 'firstName lastName email');

        // TODO: Notify tasker about the new order (e.g., via websockets, email, or in-app notification system)

        res.status(201).json({ message: 'Order placed successfully. Waiting for tasker to accept.', order: populatedOrder });
    } catch (error) {
        console.error("Error creating order:", error);
        next(error);
    }
});

// GET /api/orders/buyer - Buyer: Get their own orders
router.get('/buyer', auth, async (req, res, next) => {
    try {
        const orders = await Order.find({ buyer: req.user._id })
            .populate('gig', 'name imageUrls status') // Populate basic gig info
            .populate('tasker', 'firstName lastName profilePictureUrl') // Populate tasker info
            .sort({ createdAt: -1 });
        res.json({ orders });
    } catch (error) {
        console.error("Error fetching buyer's orders:", error);
        next(error);
    }
});

// PUT /api/orders/buyer/cancel/:orderId - Buyer: Cancel an order (if allowed by rules)
router.put('/buyer/cancel/:orderId', auth, async (req, res, next) => {
    try {
        const order = await Order.findById(req.params.orderId);
        if (!order) return res.status(404).json({ message: 'Order not found.' });
        if (!order.buyer.equals(req.user._id)) {
            return res.status(403).json({ message: 'Not authorized to cancel this order.' });
        }

        // Define cancellation rules (e.g., can only cancel if 'pending' or 'accepted' but not 'in progress')
        if (!['pending', 'accepted'].includes(order.status)) {
            return res.status(400).json({ message: `Order in status '${order.status}' cannot be canceled by buyer.` });
        }

        order.status = 'cancelled';
        order.cancelledBy = 'buyer';
        order.updatedAt = Date.now();
        // order.cancellationReason = req.body.reason || 'Cancelled by buyer.'; // Optional
        
        await order.save();
        // TODO: Notify tasker about the cancellation

        const populatedOrder = await Order.findById(order._id) // Re-populate to send updated order
            .populate('gig', 'name imageUrls')
            .populate('tasker', 'firstName lastName');
        res.json({ message: 'Order cancelled successfully.', order: populatedOrder });
    } catch (error) {
        console.error("Error cancelling order by buyer:", error);
        next(error);
    }
});


// =============================================
// TASKER ROUTES FOR ORDERS
// =============================================

// GET /api/orders/tasker - Tasker: Get orders assigned to them
router.get('/tasker', auth, async (req, res, next) => {
    try {
        const orders = await Order.find({ tasker: req.user._id })
            .populate('gig', 'name imageUrls status') // Populate basic gig info
            .populate('buyer', 'firstName lastName profilePictureUrl')   // Populate buyer info
            .sort({ createdAt: -1 });
        res.json({ orders });
    } catch (error) {
        console.error("Error fetching tasker's orders:", error);
        next(error);
    }
});

// PUT /api/orders/tasker/status/:orderId - Tasker: Update order status (accept, reject, complete, etc.)
router.put('/tasker/status/:orderId', auth, async (req, res, next) => {
    try {
        const { status, taskerNotes } = req.body; // e.g., status: 'accepted', 'in_progress', 'completed', 'rejected'
        
        const order = await Order.findById(req.params.orderId);
        if (!order) return res.status(404).json({ message: 'Order not found.' });
        if (!order.tasker.equals(req.user._id)) {
            return res.status(403).json({ message: 'Not authorized to update this order.' });
        }

        // Validate status transition (example)
        const allowedTransitions = {
            pending: ['accepted', 'rejected'],
            accepted: ['in_progress', 'cancelled'], // Tasker might cancel if cannot fulfill
            in_progress: ['completed', 'requires_revision', 'cancelled'], // 'requires_revision' if buyer requests
            // Add more transitions as needed
        };

        if (allowedTransitions[order.status] && !allowedTransitions[order.status].includes(status)) {
            return res.status(400).json({ message: `Cannot change order status from '${order.status}' to '${status}'.` });
        }
        if (!Order.schema.path('status').enumValues.includes(status)) {
            return res.status(400).json({ message: 'Invalid status provided.' });
        }


        order.status = status;
        if (taskerNotes) order.taskerNotes = taskerNotes;
        if (status === 'completed') order.completedAt = Date.now();
        // If status is 'rejected', you might add a rejectionReason field.
        // if (status === 'rejected' && req.body.rejectionReason) order.rejectionReason = req.body.rejectionReason;

        order.updatedAt = Date.now();
        await order.save();

        // TODO: Notify buyer about the status update

        const populatedOrder = await Order.findById(order._id) // Re-populate
            .populate('gig', 'name imageUrls')
            .populate('buyer', 'firstName lastName');
        res.json({ message: `Order status updated to ${status}.`, order: populatedOrder });
    } catch (error) {
        console.error("Error updating order status by tasker:", error);
        next(error);
    }
});


// GET /api/orders/tasker/recent - Tasker: Get recent completed orders for activity feed
router.get('/tasker/recent', auth, async (req, res, next) => {
  try {
    const recentOrders = await Order.find({
        tasker: req.user._id,
        status: 'completed' // Or any status you consider "recent activity"
      })
      .sort({ completedAt: -1 }) // Sort by when it was completed
      .limit(5) // Limit to a few recent ones
      .populate({ // Populate gig details
          path: 'gig',
          select: 'name imageUrls' // Select only needed fields from Gig
      })
      .populate('buyer', 'firstName lastName email'); // Populate buyer info

    // Ensure imageUrls is always an array and take the first one
    const processedRecentActivity = recentOrders.map(order => {
        let gigMainImageUrl = null;
        if (order.gig && order.gig.imageUrls && order.gig.imageUrls.length > 0) {
            gigMainImageUrl = order.gig.imageUrls[0];
        }
        // Create a new object to avoid modifying the Mongoose document directly if not needed
        const orderObject = order.toObject();
        if (orderObject.gig) {
            orderObject.gig.imageUrl = gigMainImageUrl; // Add a top-level imageUrl for convenience
        }
        return orderObject;
    });

    res.json({ recentActivity: processedRecentActivity });

  } catch (error) {
    console.error("Error fetching recent tasker activity:", error);
    // Use next(error) for consistent error handling if you have a global error handler
    next(error); 
  }
});


// GET /api/orders/tasker/dashboard-stats - Tasker: Get stats for their dashboard
router.get('/tasker/dashboard-stats', auth, async (req, res, next) => {
    try {
        const taskerId = req.user._id;

        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        // End of month: go to start of next month, then subtract 1 millisecond
        const endOfMonth = new Date(new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime() - 1);


        const monthlyEarningsAggregation = await Order.aggregate([
            { $match: { 
                tasker: taskerId, 
                status: 'completed', 
                completedAt: { $gte: startOfMonth, $lte: endOfMonth } 
            }},
            { $group: { _id: null, totalEarned: { $sum: '$price' } } }
        ]);
        const earnedInCurrentMonth = monthlyEarningsAggregation.length > 0 ? monthlyEarningsAggregation[0].totalEarned : 0;

        const activeOrdersCount = await Order.countDocuments({
            tasker: taskerId,
            // Define what you consider "active" orders for a tasker
            status: { $in: ['accepted', 'in progress', 'requires_revision'] } // Added 'requires_revision'
        });

        const activeOrdersValueAggregation = await Order.aggregate([
            { $match: { 
                tasker: taskerId, 
                status: { $in: ['accepted', 'in progress', 'requires_revision'] } 
            }},
            { $group: { _id: null, totalValue: { $sum: '$price' } } }
        ]);
        const activeOrdersValue = activeOrdersValueAggregation.length > 0 ? activeOrdersValueAggregation[0].totalValue : 0;

        const completedOrdersCount = await Order.countDocuments({ tasker: taskerId, status: 'completed' });
        const canceledOrdersCount = await Order.countDocuments({ tasker: taskerId, status: 'cancelled' }); // Ensure 'cancelled' matches your schema enum

        // Count for "Pending Approval" Gigs for this tasker
        const pendingGigsCount = await Gig.countDocuments({ user: taskerId, status: 'pending-approval' });

        // Placeholder for response rate - this would require tracking messages/response times
        const responseRate = null; 

        res.json({
            earnedInCurrentMonth,
            activeOrdersCount, // Renamed from 'activeOrders' for clarity
            activeOrdersValue,
            completedOrdersCount, // Renamed from 'completedOrders'
            canceledOrdersCount,  // Renamed from 'canceledOrders'
            pendingGigsCount,     // Added this stat
            responseRate 
        });

    } catch (error) {
        console.error("Error fetching tasker stats:", error);
        next(error);
    }
});


// =============================================
// ADMIN ROUTES FOR ORDERS (Example)
// =============================================
// router.get('/admin/all', auth, adminAuth, async (req, res, next) => { /* ... */ });
// router.put('/admin/order/:orderId/status', auth, adminAuth, async (req, res, next) => { /* ... */ });


module.exports = router;