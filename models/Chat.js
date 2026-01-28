import mongoose from 'mongoose';

const chatSchema = new mongoose.Schema({
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }],
  chatType: {
    type: String,
    enum: ['customer_vendor', 'support'],
    default: 'customer_vendor'
  },
  lastMessage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  lastMessageTime: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  },
  unreadCount: {
    type: Map,
    of: Number,
    default: new Map()
  },
  chatMetadata: {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    orderId: String,
    productId: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
chatSchema.index({ participants: 1 });
chatSchema.index({ 'participants': 1, 'chatType': 1 });
chatSchema.index({ lastMessageTime: -1 });
chatSchema.index({ 'chatMetadata.customerId': 1 });
chatSchema.index({ 'chatMetadata.vendorId': 1 });

// Virtual for chat name (for customer-vendor chats)
chatSchema.virtual('chatName').get(function() {
  if (this.chatType === 'customer_vendor' && this.participants.length >= 2) {
    // This would be populated with user data
    return 'Chat between participants';
  }
  return 'Support Chat';
});

// Static method to find chat between two users
chatSchema.statics.findChatBetweenUsers = function(userId1, userId2) {
  return this.findOne({
    participants: { $all: [userId1, userId2] },
    isActive: true
  }).populate('participants', 'firstName lastName email role profileImage');
};

// Static method to get user chats
chatSchema.statics.getUserChats = function(userId) {
  return this.find({
    participants: userId,
    isActive: true
  })
  .populate('participants', 'firstName lastName email role profileImage')
  .populate('lastMessage')
  .sort({ lastMessageTime: -1 });
};

// Instance method to update last message
chatSchema.methods.updateLastMessage = function(messageId) {
  this.lastMessage = messageId;
  this.lastMessageTime = new Date();
  return this.save();
};

// Instance method to increment unread count
chatSchema.methods.incrementUnreadCount = function(userId) {
  const currentCount = this.unreadCount.get(userId.toString()) || 0;
  this.unreadCount.set(userId.toString(), currentCount + 1);
  return this.save();
};

// Instance method to reset unread count
chatSchema.methods.resetUnreadCount = function(userId) {
  this.unreadCount.set(userId.toString(), 0);
  return this.save();
};

export default mongoose.model('Chat', chatSchema);
