# AI Agent Development - Quick Start Guide

## For New Team Member: AI Agent Development

### 1. Clone the Repository
```bash
git clone https://github.com/aj1575/Kayak_prototype.git
cd Kayak_prototype
```

### 2. Install Dependencies

```bash
# Install root dependencies
npm install

# Install backend dependencies (AI agent will integrate here)
cd backend
npm install
cd ..

# Install AI service dependencies
cd ai-service
npm install
cd ..
```

### 3. Setup Environment

#### Backend Environment
Create `backend/.env`:
```env
PORT=5001
NODE_ENV=development

# MySQL
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=kayak_user
MYSQL_PASSWORD=kayak_pass_2024
MYSQL_DATABASE=kayak_db

# MongoDB
MONGODB_URI=mongodb://localhost:27017/kayak_admin

# JWT
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=24h

# OpenAI (for AI agent)
OPENAI_API_KEY=your_openai_api_key_here

# CORS
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001
```

### 4. Start Required Services

```bash
# Make sure MySQL and MongoDB are running
brew services start mongodb-community
mysql.server start  # or: brew services start mysql

# Start the backend (Terminal 1)
npm run start:backend

# Start admin frontend (Terminal 2) - for testing
npm run start:frontend

# Start traveler frontend (Terminal 3) - for testing
npm run start:traveler
```

### 5. AI Agent Development Area

The AI agent should be developed in the `ai-service/` directory. Current structure:

```
ai-service/
├── src/
│   ├── agent.js           # Main AI agent logic
│   ├── prompts/           # AI prompts and templates
│   ├── tools/             # Agent tools/functions
│   └── integrations/      # Integration with backend
├── package.json
└── README.md (create your own)
```

### 6. AI Agent Integration Points

#### A. Backend API Endpoints (Already Available)
The AI agent can call these endpoints:

**Search & Listings:**
- `GET /api/admin/listings/flights` - Get all flights
- `GET /api/admin/listings/hotels` - Get all hotels  
- `GET /api/admin/listings/cars` - Get all cars

**User Preferences (to be implemented):**
- Store user preferences in MongoDB
- Track conversation history
- Personalize recommendations

#### B. Create AI Agent Endpoint
Add a new route in `backend/src/routes/` for AI agent:

```javascript
// backend/src/routes/aiRoutes.js
const express = require('express');
const router = express.Router();

router.post('/chat', async (req, res) => {
  const { message, userId } = req.body;
  // Call your AI agent here
  // Return recommendations
});

module.exports = router;
```

Register in `backend/src/server.js`:
```javascript
const aiRoutes = require('./routes/aiRoutes');
app.use('/api/ai', aiRoutes);
```

### 7. AI Agent Features to Implement

#### Phase 1: Basic Conversational Agent
- [ ] Accept user queries (e.g., "Find me a flight to NYC")
- [ ] Parse intent (flight search, hotel search, car rental)
- [ ] Query backend APIs
- [ ] Return formatted results

#### Phase 2: Personalization
- [ ] Store user preferences in MongoDB
- [ ] Remember past searches
- [ ] Provide personalized recommendations
- [ ] Handle multi-turn conversations

#### Phase 3: Advanced Features
- [ ] Price comparison and alerts
- [ ] Itinerary planning
- [ ] Budget optimization
- [ ] Natural language date parsing

### 8. Testing Your AI Agent

```bash
# Test the AI endpoint
curl -X POST http://localhost:5001/api/ai/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Find me a cheap flight to New York",
    "userId": "user123"
  }'
```

### 9. Recommended AI Libraries

```bash
cd ai-service
npm install openai langchain @langchain/openai
```

**Example AI Agent Setup:**
```javascript
// ai-service/src/agent.js
const { OpenAI } = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

async function processUserQuery(message) {
  const response = await openai.chat.completions.create({
    model: "gpt-4",
    messages: [
      {
        role: "system",
        content: "You are a travel booking assistant. Help users find flights, hotels, and cars."
      },
      {
        role: "user",
        content: message
      }
    ],
    functions: [
      {
        name: "search_flights",
        description: "Search for available flights",
        parameters: {
          type: "object",
          properties: {
            from: { type: "string" },
            to: { type: "string" },
            date: { type: "string" }
          }
        }
      }
    ]
  });
  
  return response;
}

module.exports = { processUserQuery };
```

### 10. Database Schema for AI Agent

**User Preferences (MongoDB):**
```javascript
// backend/src/models/UserPreferences.js
const mongoose = require('mongoose');

const userPreferencesSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  preferences: {
    budget: String,
    preferredAirlines: [String],
    seatPreference: String,
    hotelStarRating: Number
  },
  conversationHistory: [{
    message: String,
    response: String,
    timestamp: Date
  }],
  searchHistory: [{
    type: String,
    query: Object,
    timestamp: Date
  }]
});

module.exports = mongoose.model('UserPreferences', userPreferencesSchema);
```

### 11. Integration with Traveler Frontend

The AI chat can be added to the traveler frontend:

```javascript
// traveler-frontend/src/components/AIChat.js
import React, { useState } from 'react';

function AIChat() {
  const [message, setMessage] = useState('');
  const [chat, setChat] = useState([]);

  const sendMessage = async () => {
    const response = await fetch('http://localhost:5001/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, userId: 'user123' })
    });
    const data = await response.json();
    setChat([...chat, { user: message, ai: data.response }]);
    setMessage('');
  };

  return (
    <div>
      <div className="chat-history">
        {chat.map((c, i) => (
          <div key={i}>
            <p><strong>You:</strong> {c.user}</p>
            <p><strong>AI:</strong> {c.ai}</p>
          </div>
        ))}
      </div>
      <input 
        value={message} 
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Ask me anything..."
      />
      <button onClick={sendMessage}>Send</button>
    </div>
  );
}

export default AIChat;
```

### 12. Development Workflow

1. **Create a new branch:**
   ```bash
   git checkout -b feature/ai-agent
   ```

2. **Develop in `ai-service/` directory**

3. **Test locally:**
   ```bash
   npm run start:backend
   # Test your AI endpoints
   ```

4. **Commit and push:**
   ```bash
   git add .
   git commit -m "Add AI agent feature"
   git push origin feature/ai-agent
   ```

5. **Create Pull Request** on GitHub

### 13. Useful Resources

- **OpenAI API Docs:** https://platform.openai.com/docs
- **LangChain Docs:** https://js.langchain.com/docs
- **Backend API Endpoints:** See `backend/src/routes/`
- **Database Models:** See `backend/src/models/`

### 14. Need Help?

- Check existing code in `backend/src/controllers/`
- Review database schemas in `backend/src/models/`
- Test endpoints using Postman or curl
- Ask the team on Slack/Discord

## Quick Commands Reference

```bash
# Pull latest changes
git pull origin main

# Start development
npm run start:backend

# Run tests
npm test

# Check logs
tail -f backend/logs/admin-service.log
```

---

**Happy Coding! 🚀**
