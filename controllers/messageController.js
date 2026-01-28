import Message from '../models/Message.js';
import Chat from '../models/Chat.js';
import User from '../models/User.js';

// @desc    Send message
// @route   POST /messages/sendMessage
// @access  Private
const sendMessage = async (req, res) => {
  try {
    const {chatId, participantId, senderId, content, messageType = 'text', fileUrl = '' } = req.body;

    if (!chatId && !participantId) {
      return res.status(400).json({
        isSuccess: false,
        message: 'Either chat ID or participant ID is required',
        data: null
      });
    }

    if(chatId) {
      
    // Verify chat exists and user is participant
    const chat = await Chat.findById(chatId);

    if (!chat) {
      return res.status(404).json({
        isSuccess: false,
        message: 'Chat not found',
        data: null
      });
    }

    // Check if sender is participant
    const isParticipant = chat.participants.some(
      p => p._id.toString() === senderId.toString()
    );

    if (!isParticipant) {
      return res.status(403).json({
        isSuccess: false,
        message: 'Not authorized to send messages in this chat',
        data: null
      });
    }

    // Verify sender exists
    const sender = await User.findById(senderId);
    if (!sender) {
      return res.status(404).json({
        isSuccess: false,
        message: 'Sender not found',
        data: null
      });
    }

    // Create message
    const message = new Message({
      chatId,
      senderId,
      content,
      messageType,
      fileUrl: fileUrl || null
    });

    await message.save();

    // Update chat's last message
    await chat.updateLastMessage(message._id);

    // Increment unread count for other participants
    const otherParticipants = chat.participants.filter(
      p => p._id.toString() !== senderId.toString()
    );

    for (const participant of otherParticipants) {
      await chat.incrementUnreadCount(participant._id);
    }

    // Populate message with sender details
    await message.populate('senderId', 'firstName lastName email role profileImage');

    res.status(201).json({
      isSuccess: true,
      message: 'Message sent successfully',
      data: {
        message: {
          _id: message._id,
          chatId: message.chatId,
          senderId: message.senderId,
          content: message.content,
          messageType: message.messageType,
          fileUrl: message.fileUrl,
          isRead: message.isRead,
          messageStatus: message.messageStatus,
          deliveredAt: message.deliveredAt,
          createdAt: message.createdAt,
          updatedAt: message.updatedAt
        }
      }
    });
    } 
    else {
      // Create new chat when chatId is null and participantId is provided
      
      // Verify sender exists
      // const sender = await User.findById(senderId);
      // if (!sender) {
      //   return res.status(404).json({
      //     isSuccess: false,
      //     message: 'Sender not found',
      //     data: null
      //   });
      // }

      // // Verify participant exists
      // const participant = await User.findById(participantId);
      // if (!participant) {
      //   return res.status(404).json({
      //     isSuccess: false,
      //     message: 'Participant not found',
      //     data: null
      //   });
      // }

      // Check if chat already exists between these users
      let chat = await Chat.findChatBetweenUsers(senderId, participantId);

      if (!chat) {
        // Create new chat
        chat = new Chat({
          participants: [senderId, participantId],
          chatType: 'customer_vendor',
          chatMetadata: {
            customerId: sender.role === 'customer' ? senderId : participantId,
            vendorId: sender.role === 'vendor' ? senderId : participantId
          }
        });

        await chat.save();
      }

      // Create message in the chat
      const message = new Message({
        chatId: chat._id,
        senderId,
        content,
        messageType,
        fileUrl: fileUrl || null
      });

      await message.save();

      // Update chat's last message
      await chat.updateLastMessage(message._id);

      // Increment unread count for other participants
      const otherParticipants = chat.participants.filter(
        p => {
          const participantId = p._id ? p._id.toString() : p.toString();
          return participantId !== senderId.toString();
        }
      );

      for (const participant of otherParticipants) {
        const participantId = participant._id || participant;
        await chat.incrementUnreadCount(participantId);
      }

      // Populate message with sender details
      await message.populate('senderId', 'firstName lastName email role profileImage');

      // Populate chat participants
      await chat.populate('participants', 'firstName lastName email role profileImage');

      res.status(201).json({
        isSuccess: true,
        message: 'Message sent successfully',

         data: {
          message: {
            _id: message._id,
            chatId: message.chatId,
            senderId: message.senderId,
            content: message.content,
            messageType: message.messageType,
            fileUrl: message.fileUrl,
            isRead: message.isRead,
            messageStatus: message.messageStatus,
            deliveredAt: message.deliveredAt,
            createdAt: message.createdAt,
            updatedAt: message.updatedAt
          },
          chat: {
            _id: chat._id,
            participants: chat.participants,
            chatType: chat.chatType,
            isActive: chat.isActive
          }
        }
      });
    }


  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      isSuccess: false,
      message: 'Server error sending message',
      data: null
    });
  }
};

// @desc    Get messages for chat (mobile)
// @route   GET /messages/get-messagesformobile/:chatId
// @access  Private
const getMessagesForMobile = async (req, res) => {
  try {
    const { chatId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    // Verify chat exists and user is participant
    const chat = await Chat.findById(chatId);

    if (!chat) {
      return res.status(404).json({
        isSuccess: false,
        message: 'Chat not found',
        data: null
      });
    }

    // Check if user is participant
    const isParticipant = chat.participants.some(
      p => p._id.toString() === req.user._id.toString()
    );

    if (!isParticipant) {
      return res.status(403).json({
        isSuccess: false,
        message: 'Not authorized to access this chat',
        data: null
      });
    }

    // Get messages
    const messages = await Message.getMessagesForChat(chatId, limit, skip);

    // Get total count for pagination
    const totalMessages = await Message.countDocuments({ chatId });

    // Mark messages as read for current user
    await Message.markAsRead(chatId, req.user._id);

    // Reset unread count in chat
    await chat.resetUnreadCount(req.user._id);

    // Format messages for response
    const formattedMessages = messages.map(msg => ({
      _id: msg._id,
      chatId: msg.chatId,
      senderId: msg.senderId,
      content: msg.content,
      messageType: msg.messageType,
      fileUrl: msg.fileUrl,
      fileName: msg.fileName,
      fileSize: msg.fileSize,
      isRead: msg.isRead,
      readAt: msg.readAt,
      deliveredAt: msg.deliveredAt,
      messageStatus: msg.messageStatus,
      replyTo: msg.replyTo,
      metadata: msg.metadata,
      createdAt: msg.createdAt,
      updatedAt: msg.updatedAt,
      sender: msg.senderId ? {
        _id: msg.senderId._id,
        firstName: msg.senderId.firstName,
        lastName: msg.senderId.lastName,
        email: msg.senderId.email,
        role: msg.senderId.role,
        profileImage: msg.senderId.profileImage
      } : null,
      replyToMessage: msg.replyTo ? {
        _id: msg.replyTo._id,
        content: msg.replyTo.content,
        senderId: msg.replyTo.senderId
      } : null
    }));

    res.status(200).json({
      isSuccess: true,
      message: 'Messages retrieved successfully',
      data: {
        messages: formattedMessages,
        pagination: {
          page,
          limit,
          total: totalMessages,
          pages: Math.ceil(totalMessages / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      isSuccess: false,
      message: 'Server error retrieving messages',
      data: null
    });
  }
};

// @desc    Get single message
// @route   GET /messages/:messageId
// @access  Private
const getMessage = async (req, res) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findById(messageId)
      .populate('senderId', 'firstName lastName email role profileImage')
      .populate('replyTo', 'content senderId');

    if (!message) {
      return res.status(404).json({
        isSuccess: false,
        message: 'Message not found',
        data: null
      });
    }

    // Check if user has access to this message's chat
    const chat = await Chat.findById(message.chatId);

    if (!chat) {
      return res.status(404).json({
        isSuccess: false,
        message: 'Chat not found',
        data: null
      });
    }

    const isParticipant = chat.participants.some(
      p => p._id.toString() === req.user._id.toString()
    );

    if (!isParticipant) {
      return res.status(403).json({
        isSuccess: false,
        message: 'Not authorized to access this message',
        data: null
      });
    }

    res.status(200).json({
      isSuccess: true,
      message: 'Message retrieved successfully',
      data: {
        message: {
          _id: message._id,
          chatId: message.chatId,
          senderId: message.senderId,
          content: message.content,
          messageType: message.messageType,
          fileUrl: message.fileUrl,
          fileName: message.fileName,
          fileSize: message.fileSize,
          isRead: message.isRead,
          readAt: message.readAt,
          deliveredAt: message.deliveredAt,
          messageStatus: message.messageStatus,
          replyTo: message.replyTo,
          metadata: message.metadata,
          createdAt: message.createdAt,
          updatedAt: message.updatedAt,
          sender: message.senderId,
          replyToMessage: message.replyTo
        }
      }
    });

  } catch (error) {
    console.error('Get message error:', error);
    res.status(500).json({
      isSuccess: false,
      message: 'Server error retrieving message',
      data: null
    });
  }
};

// @desc    Mark message as read
// @route   PUT /messages/:messageId/read
// @access  Private
const markMessageAsRead = async (req, res) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({
        isSuccess: false,
        message: 'Message not found',
        data: null
      });
    }

    // Check if user has access to this message's chat
    const chat = await Chat.findById(message.chatId);

    if (!chat) {
      return res.status(404).json({
        isSuccess: false,
        message: 'Chat not found',
        data: null
      });
    }

    const isParticipant = chat.participants.some(
      p => p._id.toString() === req.user._id.toString()
    );

    if (!isParticipant) {
      return res.status(403).json({
        isSuccess: false,
        message: 'Not authorized to access this message',
        data: null
      });
    }

    // Only allow marking as read if user is not the sender
    if (message.senderId.toString() === req.user._id.toString()) {
      return res.status(400).json({
        isSuccess: false,
        message: 'Cannot mark your own message as read',
        data: null
      });
    }

    await message.markAsRead();

    res.status(200).json({
      isSuccess: true,
      message: 'Message marked as read',
      data: null
    });

  } catch (error) {
    console.error('Mark message as read error:', error);
    res.status(500).json({
      isSuccess: false,
      message: 'Server error marking message as read',
      data: null
    });
  }
};

// @desc    Delete message (soft delete by marking as deleted)
// @route   DELETE /messages/:messageId
// @access  Private
const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({
        isSuccess: false,
        message: 'Message not found',
        data: null
      });
    }

    // Check if user is the sender
    if (message.senderId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        isSuccess: false,
        message: 'Only message sender can delete the message',
        data: null
      });
    }

    // For soft delete, we can either remove the content or add a deleted flag
    // For now, we'll update the content to indicate deletion
    message.content = 'This message was deleted';
    message.messageType = 'deleted';
    await message.save();

    res.status(200).json({
      isSuccess: true,
      message: 'Message deleted successfully',
      data: null
    });

  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({
      isSuccess: false,
      message: 'Server error deleting message',
      data: null
    });
  }
};

export {
  sendMessage,
  getMessagesForMobile,
  getMessage,
  markMessageAsRead,
  deleteMessage
};
