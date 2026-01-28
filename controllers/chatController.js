import Chat from '../models/Chat.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { getMessagesForMobile } from './messageController.js';

// @desc    Get user chats
// @route   GET /chats/user-chats/:userId
// @access  Private
const getUserChats = async (req, res) => {
  try {
    const { userId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    // Get chats for the user
    const chats = await Chat.getUserChats(userId)
      .skip(skip)
      .limit(limit);

    // Get total count for pagination
    const totalChats = await Chat.countDocuments({
      participants: userId,
      isActive: true
    });

    // Format chat data for response
    const formattedChats = await Promise.all(chats.map(async (chat) => {
      // Get unread count for this user
      const unreadCount = await Message.getUnreadCount(chat._id, userId);

      // Get other participant info
      const otherParticipant = chat.participants.find(
        p => p._id.toString() !== userId.toString()
      );

      return {
        _id: chat._id,
        participants: chat.participants.map(p => ({
          _id: p._id,
          firstName: p.firstName,
          lastName: p.lastName,
          email: p.email,
          role: p.role,
          profileImage: p.profileImage
        })),
        otherParticipant: otherParticipant ? {
          _id: otherParticipant._id,
          firstName: otherParticipant.firstName,
          lastName: otherParticipant.lastName,
          email: otherParticipant.email,
          role: otherParticipant.role,
          profileImage: otherParticipant.profileImage
        } : null,
        lastMessage: chat.lastMessage ? {
          _id: chat.lastMessage._id,
          content: chat.lastMessage.content,
          messageType: chat.lastMessage.messageType,
          senderId: chat.lastMessage.senderId,
          createdAt: chat.lastMessage.createdAt
        } : null,
        lastMessageTime: chat.lastMessageTime,
        unreadCount,
        chatType: chat.chatType,
        isActive: chat.isActive,
        createdAt: chat.createdAt,
        updatedAt: chat.updatedAt
      };
    }));

    res.status(200).json({
      isSuccess: true,
      message: 'Chats retrieved successfully',
      data: {
        chats: formattedChats,
        pagination: {
          page,
          limit,
          total: totalChats,
          pages: Math.ceil(totalChats / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get user chats error:', error);
    res.status(500).json({
      isSuccess: false,
      message: 'Server error retrieving chats',
      data: null
    });
  }
};

// @desc    Get chat details
// @route   GET /chats/:chatId
// @access  Private
const getChatDetails = async (req, res) => {
  try {
    const { chatId } = req.params;

    const chat = await Chat.findById(chatId)
      .populate('participants', 'firstName lastName email role profileImage')
      .populate('lastMessage');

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

    // Reset unread count for current user
    await chat.resetUnreadCount(req.user._id);

    res.status(200).json({
      isSuccess: true,
      message: 'Chat details retrieved successfully',
      data: {
        chat: {
          _id: chat._id,
          participants: chat.participants,
          lastMessage: chat.lastMessage,
          lastMessageTime: chat.lastMessageTime,
          chatType: chat.chatType,
          isActive: chat.isActive,
          createdAt: chat.createdAt,
          updatedAt: chat.updatedAt
        }
      }
    });

  } catch (error) {
    console.error('Get chat details error:', error);
    res.status(500).json({
      isSuccess: false,
      message: 'Server error retrieving chat details',
      data: null
    });
  }
};

// @desc    Create new chat
// @route   POST /chats
// @access  Private
const createChat = async (req, res) => {
  try {
    const { participantId, chatType = 'customer_vendor' } = req.body;

    if (!participantId) {
      return res.status(400).json({
        isSuccess: false,
        message: 'Participant ID is required',
        data: null
      });
    }

    // Check if participant exists
    const participant = await User.findById(participantId);
    if (!participant) {
      return res.status(404).json({
        isSuccess: false,
        message: 'Participant not found',
        data: null
      });
    }

    console.log(req.user._id);
    console.log(participantId);
    // Check if chat already exists between these users
    const existingChat = await Chat.findChatBetweenUsers(req.user._id, participantId);

    if (existingChat) {
      // return res.status(200).json({
      //   isSuccess: true,
      //   message: 'Chat already exists',
      //   data: {
      //     chat: existingChat
      //   }
      // });

      // want to send chatId from existingChat in getChatDetails function - existingChat.chat.id
      console.log(" existingChat._id = ", existingChat._id);
      req.params.chatId = existingChat._id.toString();
      // return getChatDetails(req, res, existingChat._id.toString());
      return getMessagesForMobile(req, res);

    }

    // Create new chat
    // const chat = new Chat({
    //   participants: [req.user._id, participantId],
    //   chatType,
    //   chatMetadata: {
    //     customerId: req.user.role === 'customer' ? req.user._id : participantId,
    //     vendorId: req.user.role === 'vendor' ? req.user._id : participantId
    //   }
    // });

    // await chat.save();

    // // Populate participants
    // await chat.populate('participants', 'firstName lastName email role profileImage');

    // res.status(201).json({
    //   isSuccess: true,
    //   message: 'Chat created successfully',
    //   data: {
    //     chat
    //   }
    // });

    res.status(200).json({
      isSuccess: true,
      message: 'Chat not found',
      data: null
    });

  } catch (error) {
    console.error('Create chat error:', error);
    res.status(500).json({
      isSuccess: false,
      message: 'Server error creating chat',
      data: null
    });
  }
};

// @desc    Delete chat (soft delete)
// @route   DELETE /chats/:chatId
// @access  Private
const deleteChat = async (req, res) => {
  try {
    const { chatId } = req.params;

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
        message: 'Not authorized to delete this chat',
        data: null
      });
    }

    // Soft delete
    chat.isActive = false;
    await chat.save();

    res.status(200).json({
      isSuccess: true,
      message: 'Chat deleted successfully',
      data: null
    });

  } catch (error) {
    console.error('Delete chat error:', error);
    res.status(500).json({
      isSuccess: false,
      message: 'Server error deleting chat',
      data: null
    });
  }
};

export {
  getUserChats,
  getChatDetails,
  createChat,
  deleteChat
};
