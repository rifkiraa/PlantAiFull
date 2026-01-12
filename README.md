# Plant AI Backend

A modular Node.js backend for the Plant AI decision support system.

## Features

- **Authentication**: JWT-based user authentication with registration, login, and profile management
- **Chat**: AI-powered plant consultation with session management
- **Plant Identification**: Simulated plant identification from images
- **Health Assessment**: Comprehensive plant health classification based on user inputs
- **Care Tips**: Categorized plant care tips and advice

## Project Structure

\`\`\`
backend/
├── server.js              # Main entry point
├── routes/                # API route definitions
│   ├── auth.js           # Authentication routes
│   ├── chat.js           # Chat routes
│   ├── plants.js         # Plant identification routes
│   ├── health.js         # Health assessment routes
│   └── care-tips.js      # Care tips routes
├── controllers/           # Route handlers
│   ├── authController.js
│   ├── chatController.js
│   ├── plantController.js
│   ├── healthController.js
│   └── careTipsController.js
├── middleware/            # Express middleware
│   ├── auth.js           # Authentication middleware
│   ├── validators.js     # Request validation
│   ├── errorHandler.js   # Error handling
│   └── logger.js         # Request logging
├── services/              # Business logic
│   └── aiService.js      # AI response generation
├── data/                  # In-memory data stores
│   ├── users.js
│   ├── sessions.js
│   ├── assessments.js
│   ├── plants.js
│   └── care-tips.js
└── package.json
\`\`\`

## API Endpoints

### Authentication
- \`POST /api/auth/register\` - Register new user
- \`POST /api/auth/login\` - Login user
- \`POST /api/auth/logout\` - Logout user
- \`GET /api/auth/profile\` - Get user profile (protected)
- \`PUT /api/auth/profile\` - Update user profile (protected)

### Chat
- \`POST /api/chat/message\` - Send message and get AI response
- \`GET /api/chat/history/:sessionId\` - Get chat history
- \`POST /api/chat/sessions\` - Create new chat session
- \`GET /api/chat/sessions\` - Get all sessions
- \`DELETE /api/chat/sessions/:sessionId\` - Delete session

### Plants
- \`POST /api/plants/identify\` - Identify plant from image
- \`GET /api/plants\` - Get all plants
- \`GET /api/plants/search\` - Search plants
- \`GET /api/plants/:id\` - Get plant by ID
- \`GET /api/plants/:id/care-guide\` - Get plant care guide

### Health Assessment
- \`POST /api/health/assess\` - Submit health assessment
- \`GET /api/health/history\` - Get assessment history
- \`GET /api/health/:id\` - Get assessment by ID

### Care Tips
- \`GET /api/care-tips\` - Get all care tips
- \`GET /api/care-tips/quick\` - Get quick tips
- \`GET /api/care-tips/search\` - Search care tips
- \`GET /api/care-tips/category/:category\` - Get tips by category

## Getting Started

1. Install dependencies:
   \`\`\`bash
   cd backend
   npm install
   \`\`\`

2. Copy environment variables:
   \`\`\`bash
   cp .env.example .env
   \`\`\`

3. Start the server:
   \`\`\`bash
   npm run dev
   \`\`\`

4. Server runs at \`http://localhost:3000\`

## Notes

- Uses in-memory data storage (replace with database for production)
- AI responses are simulated (integrate with OpenAI/other LLM for production)
- Plant identification is simulated (integrate with ML model for production)
\`\`\`
