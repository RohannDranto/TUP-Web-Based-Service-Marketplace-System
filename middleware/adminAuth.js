// tup-web-based-service-marketplace/middleware/adminAuth.js
module.exports = function(req, res, next) {
    // This middleware should run AFTER your general 'auth' middleware,
    // so req.user should already be populated.
    if (req.user && req.user.role === 'admin' && req.user.isAdmin === true) {
        next(); // User is authenticated and is an admin, proceed
    } else {
        // If req.user is not present, it means 'auth' middleware might not have run or failed.
        // Or if user is present but not a valid admin.
        res.status(403).json({ message: 'Access denied. Admin privileges required.' });
    }
};