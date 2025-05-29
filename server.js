require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();

// Import Routes
const servicesRoutes = require('./routes/services');

// Middleware
app.use(cors());
app.use(express.json());

// **NEW: Serve static files from the 'uploads' directory**
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); //Important: Before defining other routes

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/services', servicesRoutes);
app.use('/api/reports', require('./routes/reports'));

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, 'public')));
    app.get('*', (req, res) => {
        res.sendFile(path.resolve(__dirname, 'public', 'index.html'));
    });
} else {
    // Serve static files in development
    app.use(express.static(path.join(__dirname, 'public')));
}

// MongoDB Atlas Connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB Atlas!'))
  .catch(err => console.error('MongoDB connection error:', err));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));