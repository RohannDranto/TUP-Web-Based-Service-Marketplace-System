const mongoose = require('mongoose');
const User = require('../models/User');
require('dotenv').config(); // Ensure .env variables are loaded

// Connect to MongoDB
<<<<<<< HEAD
if (!process.env.MONGODB_URI) {
  console.error('Error: MONGODB_URI is not defined in your .env file.');
  process.exit(1);
}

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB Atlas'))
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });
=======
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB Atlas'))
  .catch(err => console.error('MongoDB connection error:', err));
>>>>>>> 22722d3f6281ba400e8348f716b8f3a30c6211e6

// Create admin user
async function createAdmin() {
  try {
    // Optional: Delete existing admin to prevent duplicates if script is run multiple times
    await User.deleteOne({ email: 'admin@tup.edu.ph' });
    console.log('Checked for and removed existing admin user with the same email.');

    const adminData = {
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@tup.edu.ph',
      phone: '+639123456789',
      password: 'admin123', // This will be hashed by the User model's pre-save hook
      studentIdUrl: '/uploads/student_ids/admin.jpg', 
      role: 'admin',
      status: 'active',
      isVerified: true,
      isAdmin: true // Explicitly set isAdmin to true
    };

    // The User model's pre-save hook should handle password hashing.
    const admin = new User(adminData);
    await admin.save();
    console.log('Admin user created successfully:');
    // Fetch the created admin to verify isAdmin (optional, but good for debugging)
    const verifyAdmin = await User.findOne({ email: 'admin@tup.edu.ph' }).select('+isAdmin');
    console.log(verifyAdmin);
    
    process.exit(0);
  } catch (error) {
    console.error('Error creating admin:', error);
    process.exit(1);
  }
}

createAdmin();