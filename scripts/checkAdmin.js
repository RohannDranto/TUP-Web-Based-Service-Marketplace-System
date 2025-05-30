const mongoose = require('mongoose');
const User = require('../models/User');

async function checkAdmin() {
  try {
    require('dotenv').config();
    
    if (!process.env.MONGODB_URI) {
      console.error('MONGODB_URI not found in .env file');
      process.exit(1);
    }
    
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // First try to find admin by email
    const adminUser = await User.findOne({ email: 'admin@tup.edu.ph' });
    
    if (!adminUser) {
      console.log('No admin user found with email admin@tup.edu.ph');
      return;
    }

    console.log('\nAdmin user details:');
    console.log('------------------------');
    console.log('Email:', adminUser.email);
    console.log('Role:', adminUser.role);
    console.log('isAdmin:', adminUser.isAdmin);
    console.log('Status:', adminUser.status);
    console.log('Is Verified:', adminUser.isVerified);
    console.log('ID:', adminUser._id);
    console.log('First Name:', adminUser.firstName);
    console.log('Last Name:', adminUser.lastName);
    
    // Also try finding all users with role='admin'
    console.log('\nAll users with admin role:');
    console.log('------------------------');
    const allAdmins = await User.find({ role: 'admin' });
    if (allAdmins.length === 0) {
      console.log('No users found with admin role');
    } else {
      allAdmins.forEach(admin => {
        console.log(`- ${admin.email} (isAdmin: ${admin.isAdmin})`);
      });
    }

  } catch (error) {
    console.error('Error checking admin:', error);
  } finally {
    await mongoose.disconnect();
    process.exit();
  }
}

checkAdmin();
