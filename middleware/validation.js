import { body, param, query, validationResult } from 'express-validator';

// Handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      isSuccess: false,
      message: 'Validation failed',
      data: {
        errors: errors.array().map(err => ({
          field: err.param,
          message: err.msg,
          value: err.value
        }))
      }
    });
  }
  next();
};

// User login validation
const validateLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('role')
    .isIn(['customer', 'vendor'])
    .withMessage('Role must be either customer or vendor'),
  handleValidationErrors
];

// User registration validation
const validateRegister = [
  body('name')
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 50 })  
    .withMessage('Name must be between 2 and 50 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('role')
    .isIn(['customer', 'vendor'])
    .withMessage('Role must be either customer or vendor'),
  handleValidationErrors
];

// Send message validation
const validateSendMessage = [
  // chatId or ParticipantId is required (any one is required)
  // check for chatId for null if null then make it undefine
  body('chatId')
  .optional({ nullable: true })
  .isMongoId()
  .withMessage('Valid chat ID is required'),
  body('participantId')
    .optional()
    .isMongoId()
    .withMessage('Valid participant ID is required'),
  body('content')
    .notEmpty()
    .withMessage('Message content is required')
    .isLength({ max: 1000 })
    .withMessage('Message cannot exceed 1000 characters'),
  body('messageType')
    .optional()
    .isIn(['text', 'image', 'file', 'audio', 'video'])
    .withMessage('Invalid message type'),
  body('fileUrl')
    .optional()
    .isURL()
    .withMessage('File URL must be a valid URL'),
  handleValidationErrors
];

// Chat ID parameter validation
const validateChatId = [
  param('chatId')
    .isMongoId()
    .withMessage('Valid chat ID is required'),
  handleValidationErrors
];

// User ID parameter validation
const validateUserId = [
  param('userId')
    .isMongoId()
    .withMessage('Valid user ID is required'),
  handleValidationErrors
];

// Message ID parameter validation
const validateMessageId = [
  param('messageId')
    .isMongoId()
    .withMessage('Valid message ID is required'),
  handleValidationErrors
];

// Pagination validation
const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  handleValidationErrors
];

export {
  validateLogin,
  validateRegister,
  validateSendMessage,
  validateChatId,
  validateUserId,
  validateMessageId,
  validatePagination,
  handleValidationErrors
};
