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

module.exports = mongoose.model('Order', orderSchema);
