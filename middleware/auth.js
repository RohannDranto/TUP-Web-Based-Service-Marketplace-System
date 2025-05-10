const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const decoded = jwt.verify(token, 'your_jwt_secret_key_here');
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    // Skip verification check for admin users
    if (user.role !== 'admin') {
      if (!user.isVerified) {
        return res.status(401).json({ message: 'Account pending verification' });
      }

      if (user.status === 'suspended') {
        return res.status(401).json({ message: 'Account has been suspended' });
      }
    }

    req.user = user;
    req.token = token;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

module.exports = auth; 