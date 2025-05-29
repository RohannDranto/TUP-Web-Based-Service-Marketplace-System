// models/Order.js
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const orderSchema = new Schema({
    client: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tasker: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    gig: { type: Schema.Types.ObjectId, ref: 'Gig', required: true },
    price: { type: Number, required: true },
    requirements: { type: String, trim: true },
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
    orderDate: { type: Date, default: Date.now },
    acceptedDate: { type: Date },
    expectedDeliveryDate: { type: Date },
    submittedDate: { type: Date },
    completionDate: { type: Date },
    cancellationReason: { type: String, trim: true },
    clientReview: {
        rating: { type: Number, min: 1, max: 5 },
        comment: { type: String, trim: true },
        date: { type: Date }
    },
    taskerReview: {
        rating: { type: Number, min: 1, max: 5 },
        comment: { type: String, trim: true },
        date: { type: Date }
    },
    paymentId: { type: String },
    paymentStatus: {
        type: String,
        enum: ['pending', 'paid', 'failed', 'refunded'],
        default: 'pending'
    }
}, { timestamps: true });

orderSchema.index({ client: 1, orderDate: -1 });
orderSchema.index({ tasker: 1, orderDate: -1 });
orderSchema.index({ gig: 1 });
orderSchema.index({ status: 1 });

module.exports = mongoose.model('Order', orderSchema);