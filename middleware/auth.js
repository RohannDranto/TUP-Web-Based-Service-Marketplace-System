// tup-web-based-service-marketplace/middleware/auth.js
const jwt = require('jsonwebtoken');
const User = require('../models/User'); // Adjust path if necessary

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'Authentication required, no token provided.' });
    }
    if (!process.env.JWT_SECRET) {
        console.error("CRITICAL: JWT_SECRET is not defined for auth middleware!");
        return res.status(500).json({ message: 'Server configuration error.' });
    }    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('+isAdmin');

    if (!user) {
      return res.status(401).json({ message: 'User not found for this token.' });
    }

    // Update lastActiveAt and set isOnline to true on authenticated activity
    if (user.status === 'active') { // Only if their account is generally active
        // Fire and forget update to avoid blocking the request
        User.updateOne({ _id: user._id }, { $set: { lastActiveAt: new Date(), isOnline: true } })
            .catch(err => console.error("Error updating user activity in auth middleware:", err));
    } else if (user.isOnline) { // If account is not active but DB says they are online, mark offline
         User.updateOne({ _id: user._id }, { $set: { isOnline: false } })
            .catch(err => console.error("Error marking non-active user offline:", err));
    }    // Role/Status checks
    if (user.role !== 'admin') {
      // Check suspension status first
      if (user.status === 'suspended') {
        return res.status(401).json({ message: 'Account has been suspended' });
      }

      // Allow access to profile completion and role selection endpoints without verification
      const publicEndpoints = [
        '/api/auth/me',
        '/api/users/role',
        '/api/users/complete-profile'
      ];
      
      // If they have a role but aren't verified, block access except to public endpoints
      if (user.role !== 'none' && !user.isVerified && !publicEndpoints.some(ep => req.path.includes(ep))) {
        return res.status(401).json({ message: 'Account pending verification' });
      }
    }

    req.user = user; 
    req.token = token; 
    next();
  } catch (error) { 
    console.error('Auth middleware error:', error.message);
    if (error.name === 'JsonWebTokenError') return res.status(401).json({ message: 'Invalid token signature.' });
    if (error.name === 'TokenExpiredError') {
        // If token expired, try to mark user as offline in DB
        // This is tricky as we don't have userId without decoding.
        // Best effort, or rely on periodic cleanup for users with old lastActiveAt.
        return res.status(401).json({ message: 'Token has expired.' });
    }
    return res.status(401).json({ message: 'Authentication failed: Invalid token.' });
  }
};

module.exports = auth;