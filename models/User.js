const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: true,
        trim: true
    },
    lastName: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
        match: [/^[a-zA-Z0-9._%+-]+@tup\.edu\.ph$/, 'Please enter a valid TUP email address']
    },
    phone: { // Ensure this is named 'phone' to match the model
        type: String,
        required: true,
        trim: true
    },
    password: {
        type: String,
        required: true,
        minlength: 6
    },
    profilePictureUrl: { // <<< --- ADDED THIS FIELD
        type: String,
        default: null // Or a path to a default image e.g., '/uploads/default_avatar.png'
    },
    studentIdUrl: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ['none', 'buyer', 'tasker', 'both', 'admin'],
        default: 'none'
    },
    status: {
        type: String,
        enum: ['pending', 'active', 'suspended', 'banned'],
        default: 'pending'
    },
    suspension: {
        reason: {type: String},
        suspendedUntil: {type: Date}
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    buyerCategory: {
        type: String,
        default: null
    },
    taskerType: {
        type: String,
        default: null
    },
    applicantStatus: {
        type: String,
        enum: ['pending', 'approved', 'declined'],
        default: 'pending'
    }
});

// Hash password before saving
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();

    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});

// Method to compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);