// tup-web-based-service-marketplace/scripts/setupAdmin.js
const mongoose = require('mongoose');
const User = require('../models/User');
const fs = require('fs').promises;
const path = require('path');

async function setupAdmin() {
  try {
    // Connect to MongoDB
    await mongoose.connect('mongodb://localhost:27017/tup-marketplace');
    console.log('Connected to MongoDB');

    // Create uploads directory if it doesn't exist
    const uploadDir = path.join(__dirname, '..', 'uploads', 'student_ids');
    await fs.mkdir(uploadDir, { recursive: true });

    // Create default admin ID image if it doesn't exist
    const defaultAdminId = path.join(uploadDir, 'admin.jpg');
    try {
      await fs.access(defaultAdminId);
    } catch {
      // Create an empty file for admin ID
      await fs.writeFile(defaultAdminId, '');
      console.log('Created admin ID placeholder');
    }

    // Remove any existing admin users
    await User.deleteMany({ role: 'admin' });

    // Create new admin user
    const adminUser = new User({
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@tup.edu.ph',
      phone: '+639123456789',
      password: 'admin123',
      studentIdUrl: '/uploads/student_ids/admin.jpg',
      profilePictureUrl: '/images/admin.jpg',
      role: 'admin',
      status: 'active',
      isVerified: true,
      isAdmin: true,
      description: 'System Administrator',
      course: 'System Administration',
      skills: ['system administration']
    });

    await adminUser.save();
    console.log('Admin user created successfully');
  } catch (error) {
    console.error('Error setting up admin:', error);
  } finally {
    await mongoose.disconnect();
    process.exit();
  }
}

setupAdmin();
