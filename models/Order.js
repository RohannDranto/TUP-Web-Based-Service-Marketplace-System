<<<<<<< HEAD
const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  gig: { type: mongoose.Schema.Types.ObjectId, ref: 'Gig', required: true }, // Reference to the Gig being ordered
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // Reference to the User buying the service
  tasker: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // Reference to the User providing the service
  status: { 
    type: String, 
    enum: ['pending', 'accepted', 'in_progress', 'completed', 'cancelled', 'disputed'], // Possible order statuses
    default: 'pending' 
  },
  price: { type: Number, required: true }, // The agreed price for the order
  completedAt: { type: Date }, // Timestamp when the order was marked completed
  // Consider adding fields for reviews/ratings later if needed
  // e.g., rating: { type: Number, min: 1, max: 5 }, reviewText: { type: String }
}, { timestamps: true }); // Adds createdAt and updatedAt automatically
=======
// models/Order.js
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const orderSchema = new Schema({
    // Relationships
    client: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tasker: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    gig: { type: Schema.Types.ObjectId, ref: 'Gig', required: true },

    // General Info
    service: { type: String },
    categoryType: { type: String },
    requirements: { type: String, trim: true },

    // Tasker Info
    taskerName: { type: String },
    taskerPhone: { type: String },
    taskerImage: { type: String },

    // Scheduling Info
    date: { type: String },
    time: { type: String },
    hoursWorked: { type: Number },
    ratePerHour: { type: Number },
    otherExpenses: { type: Number },

    // Pricing & Payment
    price: { type: Number, required: true },
    paymentMethod: { type: String },
    paymentId: { type: String },
    paymentStatus: {
        type: String,
        enum: ['pending', 'paid', 'failed', 'refunded'],
        default: 'pending'
    },

    // Order Status
    status: {
        type: String,
        enum: [
            'pending_acceptance',
            'accepted',
            'in_progress',
            'submitted_for_review',
            'revision_requested',
            'completed',
            'cancelled_by_client',
            'cancelled_by_tasker',
            'declined_by_tasker',
            'disputed'
        ],
        default: 'pending_acceptance',
        required: true
    },

    // Dates
    orderDate: { type: Date, default: Date.now },
    acceptedDate: { type: Date },
    expectedDeliveryDate: { type: Date },
    submittedDate: { type: Date },
    completionDate: { type: Date },

    // Cancellation
    cancellationReason: { type: String, trim: true },

    // Reviews
    clientReview: {
        rating: { type: Number, min: 1, max: 5 },
        comment: { type: String, trim: true },
        date: { type: Date }
    },
    taskerReview: {
        rating: { type: Number, min: 1, max: 5 },
        comment: { type: String, trim: true },
        date: { type: Date }
    }

}, { timestamps: true });

// Indexes for query optimization
orderSchema.index({ client: 1, orderDate: -1 });
orderSchema.index({ tasker: 1, orderDate: -1 });
orderSchema.index({ gig: 1 });
orderSchema.index({ status: 1 });
>>>>>>> 22722d3f6281ba400e8348f716b8f3a30c6211e6

module.exports = mongoose.model('Order', orderSchema);
