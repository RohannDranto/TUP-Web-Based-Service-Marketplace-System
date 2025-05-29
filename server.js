require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();

// Import Routes - **Crucial: Import the services routes**
const servicesRoutes = require('./routes/services'); // Assuming your file is named services.js

// Middleware
app.use(cors());
app.use(express.json());

// Routes - **Ensure these are defined *before* the static route in production**
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/services', servicesRoutes); // **Crucial: Use the imported services routes**
app.use('/api/reports', require('./routes/reports'));

// Serve static files in production - **Conditional static serving**
if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, 'public'))); // Serve static files from 'public'
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'public', 'index.html'));
    });
} else {
    // Serve static files in development - **Important for development!**
    app.use(express.static(path.join(__dirname, 'public')));
}

// MongoDB Atlas Connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB Atlas!'))
  .catch(err => console.error('MongoDB connection error:', err));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));