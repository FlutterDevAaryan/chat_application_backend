import express from 'express';
const router = express.Router();

import {
  login,
  register,
  getUsersList,
  getProfile,
  updateProfile,
  logout
} from '../controllers/userController.js';

import { protect } from '../middleware/auth.js';
import { validateLogin, validateRegister } from '../middleware/validation.js';

// Public routes
router.post('/login', validateLogin, login);
router.post('/register', validateRegister, register);

// Protected routes
router.use(protect); // All routes below require authentication

router.get('/getUsersList/:role', getUsersList);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.post('/logout', logout);

export default router;
