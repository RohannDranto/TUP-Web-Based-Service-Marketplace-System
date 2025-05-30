// tup-web-based-service-marketplace/models/Gig.js

const mongoose = require('mongoose');

const gigSchema = new mongoose.Schema({
<<<<<<< HEAD
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  // This 'type' field will store the category selected from the dropdown
  type: { 
    type: String, 
    required: true 
  },
  name: { type: String, required: true, trim: true }, // Added trim
  rate: { type: Number, required: true, min: 0 },    // Added min: 0
  description: { type: String, required: true, trim: true }, // Added trim
  tags: { 
    type: [String], 
    default: [],
    // Optional: Transform tags to lowercase or perform other cleanup
    set: (tags) => Array.isArray(tags) ? tags.map(tag => tag.trim().toLowerCase()).filter(tag => tag) : []
  },
  imageUrls: { 
    type: [String], 
    default: [] 
    // You might want validation here, e.g., ensure it's an array of valid URLs or paths
  },
  // Consider adding a status field for gigs if they need approval or can be paused
  status: {
    type: String,
    enum: ['active', 'pending-approval', 'paused', 'draft', 'denied', 'requires-changes'],
    default: 'pending-approval' // Or 'draft' if you want taskers to explicitly submit for approval
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now } // Good practice to have updatedAt
});

// Middleware to update `updatedAt` field before saving
gigSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Optional: Add an index for fields that will be frequently queried or sorted
gigSchema.index({ user: 1 });
gigSchema.index({ type: 1 });
gigSchema.index({ status: 1 });
gigSchema.index({ createdAt: -1 });


=======
    user: {type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true},
    type: {type: String, required: true},
    name: {type: String, required: true},
    rate: {type: Number, required: true},
    description: {type: String, required: true},
    imageUrl: {type: String},
    status: {
        type: String,
        enum: ['pending-approval', 'active', 'paused', 'denied', 'requires-changes', 'draft', 'unknown'],
        default: 'unknown'
    },
    createdAt: {type: Date, default: Date.now}
});

>>>>>>> 22722d3f6281ba400e8348f716b8f3a30c6211e6
module.exports = mongoose.model('Gig', gigSchema);