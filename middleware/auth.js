import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Protect routes - require authentication
const protect = async (req, res, next) => {
  try {
    let token;

    // Check for token in headers
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    // Check for token in cookies (if implemented)
    if (!token && req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    // Make sure token exists
    if (!token) {
      return res.status(401).json({
        isSuccess: false,
        message: 'Not authorized to access this route',
        data: null
      });
    }

    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get user from token
      const user = await User.findById(decoded.id).select('-password');

      if (!user) {
        return res.status(401).json({
          isSuccess: false,
          message: 'No user found with this token',
          data: null
        });
      }

      // Check if user is active
      if (!user.isActive) {
        return res.status(401).json({
          isSuccess: false,
          message: 'User account is deactivated',
          data: null
        });
      }

      req.user = user;
      next();
    } catch (err) {
      return res.status(401).json({
        isSuccess: false,
        message: 'Not authorized to access this route',
        data: null
      });
    }
  } catch (error) {
    return res.status(500).json({
      isSuccess: false,
      message: 'Server error during authentication',
      data: null
    });
  }
};

// Grant access to specific roles
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        isSuccess: false,
        message: 'User not authenticated',
        data: null
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        isSuccess: false,
        message: `User role '${req.user.role}' is not authorized to access this route`,
        data: null
      });
    }

    next();
  };
};

// Check if user owns the resource or is authorized
const authorizeResource = (resourceField = 'userId') => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        isSuccess: false,
        message: 'User not authenticated',
        data: null
      });
    }

    const resourceId = req.params[resourceField] || req.body[resourceField];

    if (!resourceId) {
      return res.status(400).json({
        isSuccess: false,
        message: 'Resource ID not provided',
        data: null
      });
    }

    // Allow access if user owns the resource OR is admin/support
    if (req.user._id.toString() !== resourceId.toString() &&
        !['admin', 'support'].includes(req.user.role)) {
      return res.status(403).json({
        isSuccess: false,
        message: 'Not authorized to access this resource',
        data: null
      });
    }

    next();
  };
};

// Optional authentication - doesn't fail if no token
const optionalAuth = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('-password');

        if (user && user.isActive) {
          req.user = user;
        }
      } catch (err) {
        // Silent fail for optional auth
        req.user = null;
      }
    }

    next();
  } catch (error) {
    // Silent fail for optional auth
    req.user = null;
    next();
  }
};

export {
  protect,
  authorize,
  authorizeResource,
  optionalAuth
};
