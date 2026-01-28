import express from 'express';
const router = express.Router();

import {
  getUserChats,
  getChatDetails,
  createChat,
  deleteChat
} from '../controllers/chatController.js';

import { protect } from '../middleware/auth.js';
import {
  validateUserId,
  validateChatId,
  validatePagination
} from '../middleware/validation.js';

// All routes require authentication
router.use(protect);

// Chat routes
router.get('/user-chats/:userId', validateUserId, validatePagination, getUserChats);
router.get('/:chatId', validateChatId, getChatDetails);
router.post('/', createChat);
router.delete('/:chatId', validateChatId, deleteChat);

export default router;
