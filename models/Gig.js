const mongoose = require('mongoose');

const gigSchema = new mongoose.Schema({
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

module.exports = mongoose.model('Gig', gigSchema);