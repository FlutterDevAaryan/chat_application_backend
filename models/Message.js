import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  chatId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Chat',
    required: [true, 'Chat ID is required']
  },
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Sender ID is required']
  },
  content: {
    type: String,
    required: [true, 'Message content is required'],
    maxlength: [1000, 'Message cannot exceed 1000 characters']
  },
  messageType: {
    type: String,
    enum: ['text', 'image', 'file', 'audio', 'video'],
    default: 'text'
  },
  fileUrl: {
    type: String,
    default: null
  },
  fileName: {
    type: String,
    default: null
  },
  fileSize: {
    type: Number,
    default: null
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date,
    default: null
  },
  deliveredAt: {
    type: Date,
    default: Date.now
  },
  messageStatus: {
    type: String,
    enum: ['sent', 'delivered', 'read', 'failed'],
    default: 'sent'
  },
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message',
    default: null
  },
  metadata: {
    // Additional metadata for different message types
    imageWidth: Number,
    imageHeight: Number,
    videoDuration: Number,
    audioDuration: Number,
    mimeType: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
messageSchema.index({ chatId: 1, createdAt: -1 });
messageSchema.index({ senderId: 1 });
messageSchema.index({ chatId: 1, isRead: 1 });
messageSchema.index({ createdAt: -1 });

// Virtual for formatted timestamp
messageSchema.virtual('formattedTime').get(function() {
  return this.createdAt.toLocaleString();
});

// Pre-save middleware to update message status
messageSchema.pre('save', function(next) {
  if (this.isModified('isRead') && this.isRead && !this.readAt) {
    this.readAt = new Date();
    this.messageStatus = 'read';
  }
  next();
});

// Static method to get messages for a chat
messageSchema.statics.getMessagesForChat = function(chatId, limit = 50, skip = 0) {
  return this.find({ chatId })
    .populate('senderId', 'firstName lastName email role profileImage')
    .populate('replyTo', 'content senderId')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: 1 }); // Re-sort to ascending for display
};

// Static method to mark messages as read
messageSchema.statics.markAsRead = function(chatId, userId) {
  return this.updateMany(
    { chatId, senderId: { $ne: userId }, isRead: false },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
        messageStatus: 'read'
      }
    }
  );
};

// Static method to get unread message count
messageSchema.statics.getUnreadCount = function(chatId, userId) {
  return this.countDocuments({
    chatId,
    senderId: { $ne: userId },
    isRead: false
  });
};

// Instance method to mark as delivered
messageSchema.methods.markAsDelivered = function() {
  this.messageStatus = 'delivered';
  this.deliveredAt = new Date();
  return this.save();
};

// Instance method to mark as read
messageSchema.methods.markAsRead = function() {
  this.isRead = true;
  this.readAt = new Date();
  this.messageStatus = 'read';
  return this.save();
};

export default mongoose.model('Message', messageSchema);
