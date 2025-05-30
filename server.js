// tup-web-based-service-marketplace/server.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const http = require('http'); // For WebSocket server
const multer = require('multer');
const WebSocket = require('ws'); // WebSocket library
const jwt = require('jsonwebtoken'); // For WS authentication

const app = express();
const server = http.createServer(app); // Create HTTP server for Express and WS

// --- Route Imports ---
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const orderRoutes = require('./routes/orderRoutes');
const favoriteRoutes = require('./routes/favoriteRoutes');
const messageRoutes = require('./routes/messageRoutes'); // Added for messaging

const notificationRoutesModule = require('./routes/notificationRoutes');
const notificationRouter = notificationRoutesModule.router;

// --- Middleware ---
app.use(cors({
    origin: process.env.FRONTEND_URL || ['http://localhost:5500', 'http://localhost:5501', 'http://localhost:5502', 'http://127.0.0.1:5500', 'http://127.0.0.1:5501', 'http://127.0.0.1:5502'],
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true
}));
app.use(express.json());
<<<<<<< HEAD
app.use(express.urlencoded({ extended: true }));
=======

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); // Serve uploaded files

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/services', require('./routes/services'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/order', require('./routes/order'));
app.use('/api/profile', require('./routes/profileRoutes'));

// Serve index.html for frontend routing in production
if (process.env.NODE_ENV === 'production') {
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, 'public', 'index.html'));
  });
}
>>>>>>> 22722d3f6281ba400e8348f716b8f3a30c6211e6

// --- Static File Serving ---
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

<<<<<<< HEAD
// --- Environment Variable Checks ---
if (!process.env.JWT_SECRET) {
    console.error("FATAL ERROR: JWT_SECRET is not defined in .env file. Server cannot start.");
    process.exit(1);
}
if (!process.env.MONGODB_URI) {
    console.error("FATAL ERROR: MONGODB_URI is not defined in .env file. Server cannot start.");
    process.exit(1);
}

// --- API Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/notifications', notificationRouter);
app.use('/api/messages', messageRoutes); // Added for messaging

// --- Basic API Health Check Route ---
app.get('/api', (req, res) => res.json({ message: 'TUP GrayHub API is running.' }));


// --- WebSocket Server Setup ---
const wss = new WebSocket.Server({ server }); // Attach WebSocket server to the HTTP server
const clients = new Map(); // Map userId to WebSocket connection

// Add session tracking to detect potential user ID confusion
const sessionTracker = new Map(); // Track browser sessions to user mappings

wss.on('connection', (ws, req) => {
    let userId;
    let browserFingerprint;
    
    try {
        // Extract token from query parameter: ws://localhost:3001?token=YOUR_JWT_TOKEN
        const requestUrl = new URL(req.url, `ws://${req.headers.host}`);
        const token = requestUrl.searchParams.get('token');
        
        // Extract browser fingerprint for session tracking
        browserFingerprint = req.headers['user-agent'] + '|' + (req.headers['x-forwarded-for'] || req.connection.remoteAddress);
        
        console.log(`[WS Connection] New connection attempt. Token present: ${!!token}, URL: ${req.url}, Browser: ${browserFingerprint.substring(0, 50)}...`);
        
        if (token && process.env.JWT_SECRET) {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            userId = decoded.userId;
            console.log(`[WS Connection] Token decoded successfully. UserId: ${userId}`);
            
            // Check for potential user ID mismatch scenarios
            if (sessionTracker.has(browserFingerprint)) {
                const previousUserId = sessionTracker.get(browserFingerprint);
                if (previousUserId !== userId) {
                    console.warn(`[WS SECURITY WARNING] User ID mismatch detected! Browser fingerprint ${browserFingerprint.substring(0, 30)}... previously used by user ${previousUserId}, now connecting as ${userId}. This could indicate session sharing or account switching.`);
                }
            }
            
            // Update session tracking
            sessionTracker.set(browserFingerprint, userId);
        }
    } catch (err) {
        console.warn(`[WS Connection] Invalid token or URL parse error on connection. Error: ${err.message}, URL: ${req.url}`);
        ws.terminate();
        return;
    }

    if (!userId) {
        console.warn("WebSocket: Connection attempt without valid user ID (token missing or invalid). Terminating.");
        ws.terminate();
        return;
    }

    // Check if user already has an active connection, if so, terminate the old one
    if (clients.has(userId)) {
        console.log(`[WS Connection] User ${userId} already connected. Terminating old connection.`);
        const oldWs = clients.get(userId);
        if (oldWs !== ws) { // Only terminate if it's a different connection
            oldWs.terminate();
        }
    }

    clients.set(userId, ws);
    
    // Send connection confirmation with user ID verification
    ws.send(JSON.stringify({
        type: 'connection_confirmed',
        userId: userId,
        timestamp: new Date().toISOString(),
        message: 'WebSocket connection established'
    }));
    
    console.log(`[WS Connection] Client connected and mapped: ${userId}. Total clients: ${clients.size}`);
    console.log(`[WS Connection] Current client mappings: ${Array.from(clients.keys()).join(', ')}`);

    ws.on('message', message => {
        // Handle messages from clients if needed (e.g., for chat, keep-alive pings)
        console.log(`[WS Message] Received from ${userId}: ${message}`);
        // Example: Heartbeat/Ping-Pong
        // if (message.toString() === 'ping') {
        //     ws.send('pong');
        // }
    });

    ws.on('close', (code, reason) => {
        // Ensure we only delete if this `ws` instance is the one stored for `userId`
        if (clients.get(userId) === ws) {
            clients.delete(userId);
            console.log(`[WS Close] Client disconnected and removed: ${userId}. Reason: ${reason} (Code: ${code}). Total clients: ${clients.size}`);
        } else {
            console.log(`[WS Close] An old connection for ${userId} closed. Reason: ${reason} (Code: ${code})`);
        }
        console.log(`[WS Close] Remaining client mappings: ${Array.from(clients.keys()).join(', ')}`);
    });

    ws.on('error', (error) => {
        console.error(`[WS Error] Error for client ${userId}:`, error);
        // Ensure we only delete if this `ws` instance is the one stored for `userId`
        if (clients.get(userId) === ws) {
            clients.delete(userId); // Clean up on error
            console.log(`[WS Error] Client ${userId} removed due to error. Total clients: ${clients.size}`);
        }
    });
});

// Make `clients` map available to routes via app.locals for easy access
app.locals.wsClients = clients;


// --- Serve Frontend for Production ---
if (process.env.NODE_ENV === 'production') {
    app.get('*', (req, res) => {
        res.sendFile(path.resolve(__dirname, 'public', 'index.html'));
    });
} else {
    app.get('*', (req, res, next) => {
        if (req.originalUrl.startsWith('/api/')) {
            return next();
        }
        if (!req.originalUrl.includes('.')) {
             res.sendFile(path.resolve(__dirname, 'public', 'index.html'));
        } else {
            next();
        }
    });
}

// --- Global Error Handling Middleware ---
app.use((err, req, res, next) => {
    console.error("GLOBAL ERROR HANDLER:", err.message);
    if (process.env.NODE_ENV === 'development' && err.stack) {
        console.error("Stacktrace:", err.stack);
    }

    if (err.name === 'ValidationError') {
        return res.status(400).json({
            message: "Validation Error",
            errors: Object.values(err.errors).map(e => e.message)
        });
    }
    if (err.name === 'CastError' && err.kind === 'ObjectId') {
        return res.status(400).json({ message: "Invalid ID format provided." });
    }
    if (err instanceof multer.MulterError) {
        return res.status(400).json({ message: `File upload error: ${err.message}` });
    }
    // Add JWT error handling specifically for token issues
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({ message: 'Invalid token.' });
    }
    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ message: 'Token expired.' });
    }


    res.status(err.status || 500).json({
        message: err.message || 'An unexpected internal server error occurred.',
        ...(process.env.NODE_ENV === 'development' && { errorType: err.name, errorDetails: err.toString() })
    });
});

// --- Server Configuration and Startup ---
const PORT = parseInt(process.env.PORT || "3001", 10);
const MONGODB_URI = process.env.MONGODB_URI;

async function startServer() {
  try {
    if (!MONGODB_URI) { throw new Error("MONGODB_URI is not defined in .env file!"); }
    if (!process.env.JWT_SECRET) { throw new Error("JWT_SECRET is not defined in .env file!"); }

    console.log(`Attempting to connect to MongoDB...`);

    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 30000,
      maxPoolSize: 10,
      connectTimeoutMS: 10000,
    });
    console.log('Connected to MongoDB Atlas successfully!');

    server.listen(PORT, () => { // Use the HTTP server to listen
      console.log(`Server (HTTP & WebSocket) running on http://localhost:${PORT}`);
      console.log(`Frontend URLs allowed by CORS: ${JSON.stringify(process.env.FRONTEND_URL || ['http://localhost:5500', 'http://localhost:5501', 'http://localhost:5502', 'http://127.0.0.1:5500', 'http://127.0.0.1:5501', 'http://127.0.0.1:5502'])}`)
    });

    server.on('error', (error) => {
        if (error.syscall !== 'listen') {
            console.error("Server error not related to 'listen':", error);
            throw error;
        }
        switch (error.code) {
            case 'EACCES':
                console.error(`Port ${PORT} requires elevated privileges. Server startup failed.`);
                process.exit(1);
                break;
            case 'EADDRINUSE':
                console.error(`Port ${PORT} is already in use. Ensure no other instance is running or use 'kill-port'. Server startup failed.`);
                process.exit(1);
                break;
            default:
                console.error("An unexpected 'listen' error occurred while starting the server:", error);
                throw error;
        }
    });

  } catch (err) {
    console.error('Initial setup error (MongoDB connection or server start):', err.message);
    if (err.name === 'MongoServerSelectionError') {
        console.error("Hint: This often means the MongoDB server is unreachable. Check your connection string, IP whitelist in Atlas, and network connectivity.");
    }
    process.exit(1);
  }
}

function gracefulShutdown(signal) {
    console.log(`\n${signal} signal received. Closing server and MongoDB connection...`);
    wss.close(() => { // Close WebSocket server first
        console.log('WebSocket server closed.');
        server.close((err) => { // Then HTTP server
            if (err) {
                console.error('Error during HTTP server close:', err);
                process.exit(1);
            }
            console.log('HTTP server closed.');
            mongoose.disconnect().then(() => {
                console.log('MongoDB connection closed.');
                process.exit(0);
            }).catch(dbErr => {
                console.error('Error closing MongoDB connection:', dbErr);
                process.exit(1);
            });
        });
    });
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

startServer();
=======
// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));


>>>>>>> 22722d3f6281ba400e8348f716b8f3a30c6211e6
