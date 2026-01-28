# Chat Application Backend

A Node.js backend for a chat application supporting customer and vendor roles with real-time messaging via Socket.IO.

## Features

- **Dual Role Authentication**: Support for customer and vendor login
- **Real-time Messaging**: Socket.IO integration for instant messaging
- **Chat Management**: Create and manage chat conversations
- **Message History**: Retrieve chat history with pagination
- **JWT Authentication**: Secure token-based authentication
- **Role-based Access Control**: Different permissions for customers and vendors

## Tech Stack

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **Socket.IO** - Real-time communication
- **JWT** - Authentication tokens
- **bcryptjs** - Password hashing

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Create environment file (`.env`):
   ```env
   PORT=6065
   NODE_ENV=development
   MONGODB_URI=mongodb://localhost:27017/chat_app
   JWT_SECRET=your_super_secret_jwt_key_here
   JWT_EXPIRE=7d
   API_BASE_URL=http://45.129.87.38:6065
   ```

4. Start MongoDB service

5. Run the application:
   ```bash
   npm run dev  # Development mode with nodemon
   # or
   npm start    # Production mode
   ```

## 🌱 Database Seeding

Populate your database with sample data for testing:

```bash
npm run seed
```

This will create:
- **5 Users**: 2 customers, 3 vendors
- **6 Chats**: All customer-vendor combinations
- **38 Messages**: Realistic conversation samples

### Test Accounts
- **Customer**: `john.customer@example.com` / `password123`
- **Vendor**: `bob.vendor@example.com` / `password123`

### Sample Data Includes
- Complete user profiles with addresses
- Chat conversations between customers and vendors
- Various message types (text, file attachments)
- Realistic timestamps and message sequences

## API Endpoints

### Authentication

#### Register
```http
POST /user/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john.doe@example.com",
  "password": "password123",
  "role": "customer" | "vendor"
}
```

**Response:**
```json
{
  "isSuccess": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "_id": "...",
      "email": "john.doe@example.com",
      "role": "customer",
      "name": "John Doe",
      "isActive": true,
      "createdAt": "...",
      "updatedAt": "..."
    },
    "token": "jwt_token_here"
  }
}
```

#### Login
```http
POST /user/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "role": "customer" | "vendor"
}
```

**Response:**
```json
{
  "isSuccess": true,
  "message": "Login successful",
  "data": {
    "user": {
      "_id": "...",
      "email": "...",
      "role": "...",
      "firstName": "...",
      "lastName": "..."
    },
    "token": "jwt_token_here"
  }
}
```

### Chat Management

#### Get User Chats
```http
GET /chats/user-chats/:userId?page=1&limit=20
Authorization: Bearer <token>
```

#### Get Chat Messages
```http
GET /messages/get-messagesformobile/:chatId?page=1&limit=50
Authorization: Bearer <token>
```

### Messaging

#### Send Message
```http
POST /messages/sendMessage
Authorization: Bearer <token>
Content-Type: application/json

{
  "chatId": "chat_id_here",
  "senderId": "sender_id_here",
  "content": "Hello, world!",
  "messageType": "text",
  "fileUrl": ""
}
```

## Socket.IO Events

### Client to Server

#### Join Chat
```javascript
socket.emit('join', userId);
```

#### Send Message
```javascript
socket.emit('sendMessage', {
  chatId: 'chat_id',
  senderId: 'sender_id',
  receiverId: 'receiver_id',
  content: 'message content',
  messageType: 'text',
  fileUrl: ''
});
```

#### Typing Indicator
```javascript
socket.emit('typing', {
  chatId: 'chat_id',
  senderId: 'sender_id',
  receiverId: 'receiver_id',
  isTyping: true
});
```

### Server to Client

#### Receive Message
```javascript
socket.on('receiveMessage', (data) => {
  console.log('New message:', data);
});
```

#### Message Sent Confirmation
```javascript
socket.on('messageSent', (data) => {
  console.log('Message sent:', data);
});
```

#### User Typing
```javascript
socket.on('userTyping', (data) => {
  console.log('User typing:', data);
});
```

#### Message Error
```javascript
socket.on('messageError', (data) => {
  console.error('Message error:', data);
});
```

## Project Structure

```
├── controllers/          # Request handlers
│   ├── userController.js
│   ├── chatController.js
│   └── messageController.js
├── models/              # Database models
│   ├── User.js
│   ├── Chat.js
│   └── Message.js
├── routes/              # API routes
│   ├── userRoutes.js
│   ├── chatRoutes.js
│   └── messageRoutes.js
├── middleware/          # Custom middleware
│   ├── auth.js
│   ├── errorHandler.js
│   └── validation.js
├── utils/               # Utility functions
│   └── jwt.js
├── config/              # Configuration files
│   └── database.js
├── server.js            # Main server file
├── package.json
└── README.md
```

## Response Format

All API responses follow a consistent format:

**Success Response:**
```json
{
  "isSuccess": true,
  "message": "Operation successful",
  "data": { ... }
}
```

**Error Response:**
```json
{
  "isSuccess": false,
  "message": "Error description",
  "data": null
}
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 6065 |
| `NODE_ENV` | Environment | development |
| `MONGODB_URI` | MongoDB connection string | mongodb://localhost:27017/chat_app |
| `JWT_SECRET` | JWT signing secret | - |
| `JWT_EXPIRE` | JWT expiration time | 7d |
| `API_BASE_URL` | Base API URL | - |
| `RATE_LIMIT_WINDOW` | Rate limit window (minutes) | 15 |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | 100 |

## Development

- Use `npm run dev` for development with auto-restart
- MongoDB should be running locally or configure `MONGODB_URI` for remote database
- API documentation can be enhanced with tools like Swagger/OpenAPI

## Security Features

- JWT token authentication
- Password hashing with bcrypt
- Rate limiting
- CORS protection
- Helmet security headers
- Input validation and sanitization
- SQL injection protection (MongoDB)

## License

ISC
