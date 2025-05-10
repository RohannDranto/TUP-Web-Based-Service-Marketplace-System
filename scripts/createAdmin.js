const mongoose = require('mongoose');
const User = require('../models/User');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/tup-marketplace')
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Create admin user
async function createAdmin() {
  try {
    const adminData = {
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@tup.edu.ph',
      phone: '+639123456789',
      password: 'admin123', // This will be hashed by the User model
      studentIdUrl: '/uploads/student_ids/admin.jpg', // You'll need to add this file
      role: 'admin',
      status: 'active',
      isVerified: true
    };

    const admin = new User(adminData);
    await admin.save();
    console.log('Admin user created successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error creating admin:', error);
    process.exit(1);
  }
}

createAdmin(); 