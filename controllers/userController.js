import jwt from 'jsonwebtoken';
import User from '../models/User.js';


const getUsersList = async (req, res) => {
  try {
    const { role } = req.params;

    // Determine target role: if param is 'customer', get 'vendor' list, and vice versa
    let targetRole;
    if (role === 'customer') {
      targetRole = 'vendor';
    } else if (role === 'vendor') {
      targetRole = 'customer';
    } else {
      return res.status(400).json({
        isSuccess: false,
        message: 'Invalid role',
        data: null
      });
    }

    // Get list of users by target role
    const users = await User.getUsersList(targetRole);


    res.status(200).json({
      isSuccess: true,
      message: 'Users list retrieved successfully',
      data: users
    });
  } catch (error) {
    console.error('Get users list error:', error);
    res.status(500).json({
      isSuccess: false,
      message: 'Server error retrieving users list',
      data: null
    });
  }
};

// @desc    Login user
// @route   POST /user/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    // Validate input
    if (!email || !password || !role) {
      return res.status(400).json({
        isSuccess: false,
        message: 'Please provide email, password, and role',
        data: null
      });
    }

    // Check if role is valid
    if (!['customer', 'vendor'].includes(role)) {
      return res.status(400).json({
        isSuccess: false,
        message: 'Role must be either customer or vendor',
        data: null
      });
    }

    // Find user by email and role
    const user = await User.findByEmailAndRole(email, role).select('+password');

    if (!user) {
      return res.status(401).json({
        isSuccess: false,
        message: 'Invalid credentials',
        data: null
      });
    }

    // Check password
    const isMatch = await user.matchPassword(password);

    if (!isMatch) {
      return res.status(401).json({
        isSuccess: false,
        message: 'Invalid credentials',
        data: null
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Create token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    // Return user data without password
    const userData = {
      _id: user._id,
      email: user.email,    
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      profileImage: user.profileImage,
      address: user.address,
      isActive: user.isActive,
      lastLogin: user.lastLogin,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };

    res.status(200).json({
      isSuccess: true,
      message: 'Login successful',
      data: {
        user: userData,
        token
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      isSuccess: false,
      message: 'Server error during login',
      data: null
    });
  }
};

// @desc    Get current user profile
// @route   GET /user/profile
// @access  Private
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        isSuccess: false,
        message: 'User not found',
        data: null
      });
    }

    res.status(200).json({
      isSuccess: true,
      message: 'Profile retrieved successfully',
      data: {
        user: {
          _id: user._id,
          email: user.email,
          role: user.role,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone,
          profileImage: user.profileImage,
          address: user.address,
          isActive: user.isActive,
          lastLogin: user.lastLogin,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        }
      }
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      isSuccess: false,
      message: 'Server error retrieving profile',
      data: null
    });
  }
};

// @desc    Update user profile
// @route   PUT /user/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const allowedFields = [
      'firstName', 'lastName', 'phone', 'profileImage', 'address'
    ];

    const updates = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({
        isSuccess: false,
        message: 'User not found',
        data: null
      });
    }

    res.status(200).json({
      isSuccess: true,
      message: 'Profile updated successfully',
      data: {
        user: {
          _id: user._id,
          email: user.email,
          role: user.role,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone,
          profileImage: user.profileImage,
          address: user.address,
          updatedAt: user.updatedAt
        }
      }
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      isSuccess: false,
      message: 'Server error updating profile',
      data: null
    });
  }
};

// @desc    Logout user (client-side token removal)
// @route   POST /user/logout
// @access  Private
const logout = async (req, res) => {
  res.status(200).json({
    isSuccess: true,
    message: 'Logged out successfully',
    data: null
  });
};

// @desc    Register user
// @route   POST /user/register
// @access  Public
const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // Validation
    if (!name || !email || !password || !role) {
      return res.status(400).json({
        isSuccess: false,
        message: 'Please provide all required fields: name, email, password, role',
        data: null
      });
    }

    // Check if role is valid
    if (!['customer', 'vendor'].includes(role)) {
      return res.status(400).json({
        isSuccess: false,
        message: 'Role must be either customer or vendor',
        data: null
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        isSuccess: false,
        message: 'User with this email already exists',
        data: null
      });
    }

    // Create user
    const user = new User({
      name,
      email,
      password,
      role
    });

    await user.save();

    // Create token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    // Return user data without password
    const userData = {
      _id: user._id,
      email: user.email,
      role: user.role,
      name: user.name,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };

    res.status(201).json({
      isSuccess: true,
      message: 'User registered successfully',
      data: {
        user: userData,
        token
      }
    });

    

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      isSuccess: false,
      message: 'Server error during registration',
      data: null
    });
  }
};



export {
  login,
  register,
  getUsersList,
  getProfile,
  updateProfile,
  logout
};
