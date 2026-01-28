import express from 'express';
const router = express.Router();

import {
  sendMessage,
  getMessagesForMobile,
  getMessage,
  markMessageAsRead,
  deleteMessage
} from '../controllers/messageController.js';

import { protect } from '../middleware/auth.js';
import {
  validateSendMessage,
  validateChatId,
  validateMessageId,
  validatePagination
} from '../middleware/validation.js';

// All routes require authentication
router.use(protect);

// Message routes
router.post('/sendMessage', validateSendMessage, sendMessage);
router.get('/get-messagesformobile/:chatId', validateChatId, validatePagination, getMessagesForMobile);
router.get('/:messageId', validateMessageId, getMessage);
router.put('/:messageId/read', validateMessageId, markMessageAsRead);
router.delete('/:messageId', validateMessageId, deleteMessage);

export default router;
