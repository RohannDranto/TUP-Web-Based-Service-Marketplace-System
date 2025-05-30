// tup-web-based-service-marketplace/models/User.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
<<<<<<< HEAD
  firstName: { type: String, required: [true, 'First name is required.'], trim: true },
  lastName: { type: String, required: [true, 'Last name is required.'], trim: true },
  email: {
    type: String, required: [true, 'Email address is required.'], unique: true, trim: true, lowercase: true,
    match: [/^[a-zA-Z0-9._%+-]+@tup\.edu\.ph$/, 'Please enter a valid TUP email address (e.g., example@tup.edu.ph).']
  },
  phone: { type: String, required: [true, 'Phone number is required.'], trim: true },
  password: { type: String, required: [true, 'Password is required.'], minlength: [6, 'Password must be at least 6 characters long.'] },
  studentIdUrl: { type: String, required: [true, 'A student ID image is required for registration.'] },
  profilePictureUrl: { type: String, default: null },
  description: { type: String, trim: true, maxlength: [1000, 'Description cannot exceed 1000 characters.'], default: '' },
  skills: {
    type: [String], default: [],
    set: (skills) => Array.isArray(skills) ? skills.map(skill => String(skill).trim().toLowerCase()).filter(skill => skill) : []
  },
  course: { type: String, trim: true, default: '' },
  role: {
    type: String, enum: { values: ['none', 'buyer', 'tasker', 'both', 'admin'], message: '{VALUE} is not a supported role.' },
    default: 'none'
  },
  status: {
    type: String, enum: { values: ['incomplete-profile', 'pending', 'active', 'suspended'], message: '{VALUE} is not a supported status.' },
    default: 'incomplete-profile'
  },
  isAdmin: { type: Boolean, default: false },  // Removed immutable: true
  isVerified: { type: Boolean, default: false },
  buyerCategory: { type: String, trim: true, default: null },
  taskerType: { type: String, trim: true, default: null },
  tagline: { type: String, trim: true, maxlength: [150, 'Tagline cannot exceed 150 characters.'], default: '' },
  overallRating: { type: Number, default: 0, min: 0, max: 5 },
  totalReviews: { type: Number, default: 0, min: 0 },
  ordersCompleted: { type: Number, default: 0, min: 0 },
  isOnline: { type: Boolean, default: false },
  lastActiveAt: { type: Date, default: Date.now },
  
  favoriteGigs: [{ // Array of ObjectIds referencing Gigs
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Gig'
  }],

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

userSchema.pre('save', async function(next) {
  this.updatedAt = Date.now();
  if (this.isModified('password')) {
    try {
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(this.password, salt);
    } catch (error) {
      return next(error);
    }
  }
  next();
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  try {
    console.log('Comparing passwords:');
    console.log('Candidate password:', candidatePassword);
    console.log('Stored password hash:', this.password);
    const isMatch = await bcrypt.compare(candidatePassword, this.password);
    console.log('Password match result:', isMatch);
    return isMatch;
  } catch (error) {
    console.error('Error comparing passwords:', error);
    throw error; // Let's throw the error to see what's going wrong
  }
};

// Always include isAdmin in all queries
userSchema.pre('find', function() {
  if (!this._fields || !Object.keys(this._fields).length) {
    this.select('+isAdmin');
  }
});

userSchema.pre('findOne', function() {
  this.select('+isAdmin');
});

userSchema.pre('findById', function() { // Added this hook
  this.select('+isAdmin');
});

=======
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

>>>>>>> 22722d3f6281ba400e8348f716b8f3a30c6211e6
module.exports = mongoose.model('User', userSchema);