import 'dotenv/config';
import express from 'express';
import http from 'http';
import { Server as socketIo } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import connectDB from './config/database.js';

// Import routes
import userRoutes from './routes/userRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import messageRoutes from './routes/messageRoutes.js';

// Import middleware
import { errorHandler, notFound } from './middleware/errorHandler.js';

const app = express();
const server = http.createServer(app);

// Connect to database
connectDB();

// Rate limiting
const limiter = rateLimit({
  windowMs: (process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000, // 15 minutes
  max: process.env.RATE_LIMIT_MAX_REQUESTS || 100, // limit each IP to 100 requests per windowMs
  message: {
    isSuccess: false,
    message: 'Too many requests from this IP, please try again later.',
    data: null
  }
});

// Middleware
app.use(helmet());
app.use(limiter);
app.use(cors({
  origin: process.env.SOCKET_CORS_ORIGIN || 'http://localhost:6065',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Socket.IO setup
const io = new socketIo(server, {
  cors: {
    origin: process.env.SOCKET_CORS_ORIGIN || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Store active users
const activeUsers = new Map();

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Join user to their personal room
  socket.on('join_chat', (userId) => {
    socket.join(userId);
    activeUsers.set(userId, socket.id);
    console.log(`User ${userId} joined with socket ${socket.id}`);
    
    // Notify that user is online
    socket.broadcast.emit('user_online', { userId });
  });

  // Leave chat room
  socket.on('leave_chat', (userId) => {
    socket.leave(userId);
    console.log(`User ${userId} left chat`);
  });

  // Handle sending messages
  socket.on('send_message', async (data) => {
    try {
      const { chatId, senderId, receiverId, content, messageType, fileUrl } = data;

      // Emit to receiver if online
      if (activeUsers.has(receiverId)) {
        console.log(`Sending message to ${receiverId}`);
        io.to(activeUsers.get(receiverId)).emit('receive_message', {
          chatId,
          senderId,
          content,
          messageType,
          fileUrl,
          timestamp: new Date()
        });
      }

      // Emit back to sender for confirmation
      socket.emit('send_message', {
        chatId,
        senderId,
        content,
        messageType,
        fileUrl,
        timestamp: new Date()
      });

    } catch (error) {
      socket.emit('messageError', {
        isSuccess: false,
        message: 'Failed to send message',
        error: error.message
      });
    }
  });

  // Handle typing start indicator
  socket.on('typing_start', (data) => {
    const { chatId, senderId, receiverId } = data;
    if (activeUsers.has(receiverId)) {
      io.to(activeUsers.get(receiverId)).emit('typing_start', {
        chatId,
        senderId,
        isTyping: true
      });
    }
  });

  // Handle typing stop indicator
  socket.on('typing_stop', (data) => {
    const { chatId, senderId, receiverId } = data;
    if (activeUsers.has(receiverId)) {
      io.to(activeUsers.get(receiverId)).emit('typing_stop', {
        chatId,
        senderId,
        isTyping: false
      });
    }
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    // Remove user from active users and notify others
    for (const [userId, socketId] of activeUsers.entries()) {
      if (socketId === socket.id) {
        activeUsers.delete(userId);
        // Notify that user is offline
        socket.broadcast.emit('user_offline', { userId });
        break;
      }
    }
  });
});

app.use((req, res, next) => {
  console.log(`\n🔵${req.method} ${req.originalUrl}`);
  console.log('📦 Body:', req.body);
  // want to print the response body too
  console.log('📦 Response Body:', res.body);
  next();
});

// Routes
app.use('/user', userRoutes);
app.use('/chats', chatRoutes);
app.use('/messages', messageRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    isSuccess: true,
    message: 'Server is running',
    data: {
      timestamp: new Date(),
      uptime: process.uptime()
    }
  });
});

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 6065;

server.listen(PORT,'0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.log(`Error: ${err.message}`);
  server.close(() => {
    process.exit(1);
  });
});

export { app, server, io };
