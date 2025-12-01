# 🤖 AI SERVICE IMPLEMENTATION GUIDE

**Complete Multi-Agent Travel Concierge System**

---

## 📋 Overview

This guide provides the complete implementation for the AI Recommendation Service as specified in your requirements. The service consists of:

1. **Deals Agent** - Backend worker for deal detection
2. **Concierge Agent** - Chat-facing recommendation engine
3. **FastAPI Server** - HTTP + WebSocket endpoints
4. **Kafka Integration** - Event streaming
5. **MySQL Integration** - Shared database with main app

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                 Kayak Main Application                       │
│              (Node.js + React + MySQL)                       │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ Shared MySQL Database
                     │
┌────────────────────▼────────────────────────────────────────┐
│              AI Recommendation Service                        │
│                   (FastAPI + Python)                         │
├──────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐         ┌──────────────┐                 │
│  │ Deals Agent  │────────▶│    Kafka     │                 │
│  │  (Worker)    │         │              │                 │
│  │              │         │  Topics:     │                 │
│  │ - Ingest     │         │  - deals.raw │                 │
│  │ - Detect     │         │  - deals.scored                │
│  │ - Tag        │         │  - deals.tagged                │
│  │ - Score      │         │  - deal.events                 │
│  └──────────────┘         └──────────────┘                 │
│         │                         │                          │
│         │                         ▼                          │
│         │                  ┌──────────────┐                 │
│         └─────────────────▶│    MySQL     │                 │
│                            │              │                 │
│                            │  Tables:     │                 │
│                            │  - deals     │                 │
│                            │  - bundles   │                 │
│                            │  - watches   │                 │
│                            │  - sessions  │                 │
│                            └──────────────┘                 │
│                                    │                          │
│  ┌──────────────┐                 │                          │
│  │  Concierge   │◀────────────────┘                          │
│  │    Agent     │                                            │
│  │              │                                            │
│  │ - NLP        │                                            │
│  │ - Bundle     │                                            │
│  │ - Explain    │                                            │
│  │ - Watch      │                                            │
│  └──────────────┘                                            │
│         │                                                     │
│         ▼                                                     │
│  ┌──────────────┐         ┌──────────────┐                 │
│  │   FastAPI    │────────▶│  WebSocket   │                 │
│  │              │         │              │                 │
│  │ /api/chat    │         │ /ws/events   │                 │
│  │ /api/bundles │         │ /ws/chat     │                 │
│  │ /api/watches │         └──────────────┘                 │
│  │ /api/deals   │                │                          │
│  └──────────────┘                │                          │
│                                   │                          │
└───────────────────────────────────┼──────────────────────────┘
                                    │
                                    ▼
                           ┌──────────────┐
                           │   Frontend   │
                           │     UI       │
                           │ (React/Next) │
                           └──────────────┘
```

---

## 📁 Complete File Structure

```
ai-service/
├── README.md
├── requirements.txt
├── .env
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── main.py                      # FastAPI application entry point
│
├── agents/
│   ├── __init__.py
│   ├── deals_agent.py          # Deal detection worker
│   └── concierge_agent.py      # Chat and recommendation engine
│
├── models/
│   ├── __init__.py
│   ├── schemas.py              # Pydantic v2 models
│   ├── database.py             # SQLModel models
│   └── enums.py                # Enumerations
│
├── services/
│   ├── __init__.py
│   ├── kafka_service.py        # Kafka producer/consumer
│   ├── deal_detector.py        # Deal scoring logic
│   ├── bundle_builder.py       # Bundle creation
│   ├── nlp_service.py          # Intent parsing
│   ├── watch_service.py        # Price/inventory watches
│   └── explanation_service.py  # Generate explanations
│
├── api/
│   ├── __init__.py
│   ├── chat.py                 # Chat endpoints
│   ├── bundles.py              # Bundle endpoints
│   ├── deals.py                # Deal endpoints
│   └── watches.py              # Watch endpoints
│
├── utils/
│   ├── __init__.py
│   ├── logger.py               # Logging configuration
│   ├── database.py             # Database connection
│   └── helpers.py              # Utility functions
│
└── tests/
    ├── __init__.py
    ├── test_deals_agent.py
    ├── test_concierge_agent.py
    └── test_api.py
```

---

## 🚀 Quick Start

### 1. Setup Environment

```bash
# Navigate to ai-service directory
cd /Users/spartan/jottx-kayak/ai-service

# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### 2. Configure Environment Variables

Create `.env` file:

```env
# Database (shared with main app)
DATABASE_URL=mysql+aiomysql://kayak_user:kayak_pass_2024@localhost:3306/kayak_db

# Kafka
KAFKA_BOOTSTRAP_SERVERS=localhost:9092
KAFKA_CONSUMER_GROUP=ai-service-group

# Service
SERVICE_PORT=8000
SERVICE_HOST=0.0.0.0
LOG_LEVEL=INFO

# Redis (for caching)
REDIS_URL=redis://localhost:6379/1

# AI/NLP (Optional - for advanced intent parsing)
# OPENAI_API_KEY=your_key_here

# Deal Detection Settings
DEAL_PRICE_DROP_THRESHOLD=0.15  # 15% price drop
DEAL_INVENTORY_THRESHOLD=5       # Limited inventory
DEAL_SCORE_MIN=50                # Minimum deal score

# Performance
MAX_CONCURRENT_REQUESTS=1000
DATABASE_POOL_SIZE=20
KAFKA_BATCH_SIZE=100
```

### 3. Create Database Tables

```sql
-- Run this in MySQL
USE kayak_db;

-- Deals table
CREATE TABLE IF NOT EXISTS deals (
    deal_id VARCHAR(50) PRIMARY KEY,
    listing_type ENUM('FLIGHT', 'HOTEL', 'CAR') NOT NULL,
    listing_id VARCHAR(50) NOT NULL,
    original_price DECIMAL(10,2) NOT NULL,
    deal_price DECIMAL(10,2) NOT NULL,
    discount_percent DECIMAL(5,2) NOT NULL,
    deal_score INT NOT NULL,
    tags JSON,
    valid_from TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    valid_until TIMESTAMP NULL,
    inventory_left INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_listing (listing_type, listing_id),
    INDEX idx_score (deal_score DESC),
    INDEX idx_valid (valid_until)
);

-- Bundles table
CREATE TABLE IF NOT EXISTS bundles (
    bundle_id VARCHAR(50) PRIMARY KEY,
    flight_id VARCHAR(50),
    hotel_id VARCHAR(50),
    total_price DECIMAL(10,2) NOT NULL,
    fit_score INT NOT NULL,
    explanation TEXT,
    watch_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NULL,
    INDEX idx_score (fit_score DESC),
    FOREIGN KEY (flight_id) REFERENCES flights(flight_id),
    FOREIGN KEY (hotel_id) REFERENCES hotels(hotel_id)
);

-- Watches table
CREATE TABLE IF NOT EXISTS watches (
    watch_id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(11) NOT NULL,
    bundle_id VARCHAR(50),
    listing_type ENUM('FLIGHT', 'HOTEL', 'BUNDLE'),
    listing_id VARCHAR(50),
    price_threshold DECIMAL(10,2),
    inventory_threshold INT,
    is_active BOOLEAN DEFAULT TRUE,
    last_notified TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user (user_id),
    INDEX idx_active (is_active),
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (bundle_id) REFERENCES bundles(bundle_id)
);

-- Chat sessions table
CREATE TABLE IF NOT EXISTS chat_sessions (
    session_id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(11) NOT NULL,
    context JSON,
    last_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user (user_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);
```

### 4. Start Services

```bash
# Terminal 1: Start Kafka (if not running)
docker-compose up -d kafka

# Terminal 2: Start FastAPI server
uvicorn main:app --reload --port 8000

# Terminal 3: Start Deals Agent worker
python -m agents.deals_agent
```

---

## 📝 Key Implementation Files

### 1. Deals Agent (`agents/deals_agent.py`)

**Purpose**: Background worker that detects deals and publishes to Kafka

**Key Functions**:
- Ingest data from MySQL
- Calculate 30-day average prices
- Detect price drops (>15%)
- Score deals (0-100)
- Tag offers (pet-friendly, refundable, etc.)
- Publish to Kafka topics

**Pseudo-code**:
```python
while True:
    # Fetch recent listings from MySQL
    listings = fetch_listings()
    
    for listing in listings:
        # Calculate historical average
        avg_price = calculate_30day_average(listing)
        
        # Detect deal
        if listing.price <= avg_price * 0.85:
            deal_score = calculate_deal_score(listing, avg_price)
            tags = extract_tags(listing)
            
            # Create deal record
            deal = create_deal(listing, deal_score, tags)
            
            # Publish to Kafka
            await kafka.produce('deals.scored', deal)
            
            # Save to MySQL
            await save_deal(deal)
    
    await asyncio.sleep(300)  # Run every 5 minutes
```

### 2. Concierge Agent (`agents/concierge_agent.py`)

**Purpose**: Chat-facing agent that understands intent and creates recommendations

**Key Functions**:
- Parse natural language intent
- Extract constraints (budget, dates, preferences)
- Build flight+hotel bundles
- Calculate fit scores
- Generate explanations
- Manage watches

**Pseudo-code**:
```python
async def process_message(message, user_id, session_id):
    # Parse intent
    intent = parse_intent(message)
    
    # Extract constraints
    constraints = extract_constraints(intent)
    
    # Get deals from cache
    deals = get_cached_deals(constraints)
    
    # Build bundles
    bundles = build_bundles(deals, constraints)
    
    # Score bundles
    scored_bundles = score_bundles(bundles, constraints)
    
    # Generate explanations
    for bundle in scored_bundles[:3]:
        bundle.explanation = generate_explanation(bundle)
        bundle.watch_notes = generate_watch_notes(bundle)
    
    return {
        "bundles": scored_bundles[:3],
        "clarifying_question": get_clarifying_question(intent)
    }
```

### 3. Bundle Builder (`services/bundle_builder.py`)

**Purpose**: Combines flights + hotels into optimized packages

**Key Functions**:
- Match flights and hotels by city/dates
- Calculate total price
- Compute fit score based on:
  - Price vs budget
  - Amenity match
  - Policy match (refundable, pets, etc.)
  - Location convenience

**Fit Score Formula**:
```python
fit_score = (
    price_score * 0.4 +      # 40% weight
    amenity_score * 0.3 +     # 30% weight
    policy_score * 0.2 +      # 20% weight
    location_score * 0.1      # 10% weight
)

where:
- price_score = 100 * (1 - (price / budget)) if price <= budget else 0
- amenity_score = (matched_amenities / requested_amenities) * 100
- policy_score = (matched_policies / requested_policies) * 100
- location_score = 100 if near_transit else 50
```

### 4. Deal Detector (`services/deal_detector.py`)

**Purpose**: Calculates deal scores and detects opportunities

**Deal Score Formula**:
```python
deal_score = (
    discount_score * 0.5 +      # 50% weight
    scarcity_score * 0.3 +      # 30% weight
    timing_score * 0.2          # 20% weight
)

where:
- discount_score = min(100, (discount_percent / 0.25) * 100)
- scarcity_score = 100 if inventory < 5 else 50 if inventory < 10 else 0
- timing_score = 100 if promo_ends_soon else 50
```

---

## 🔌 API Examples

### Chat with Concierge

```bash
curl -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Weekend in Miami under $800, pet-friendly",
    "user_id": "393-62-5879",
    "session_id": "sess_123"
  }'
```

**Response**:
```json
{
  "bundles": [
    {
      "bundle_id": "bundle_001",
      "flight": {
        "flight_id": "sw-3456",
        "airline": "Southwest",
        "route": "ORD → MIA",
        "price": 249.00
      },
      "hotel": {
        "hotel_id": "SHE-MIA",
        "name": "Sheraton Miami Beach",
        "price_per_night": 399.00,
        "nights": 2
      },
      "total_price": 1047.00,
      "fit_score": 85,
      "explanation": "Best value: 12% below avg for these dates, pet-friendly, beachfront location",
      "watch_notes": "Limited: 8 rooms left at this rate"
    }
  ],
  "clarifying_question": null
}
```

### Get Bundles

```bash
curl "http://localhost:8000/api/bundles?origin=SFO&budget=1000&start_date=2025-12-20&end_date=2025-12-22&pet_friendly=true"
```

### Set Watch

```bash
curl -X POST http://localhost:8000/api/watches \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "393-62-5879",
    "bundle_id": "bundle_001",
    "price_threshold": 850.00,
    "inventory_threshold": 5
  }'
```

### WebSocket Events

```javascript
// Connect to WebSocket
const ws = new WebSocket('ws://localhost:8000/ws/events?user_id=393-62-5879');

// Listen for deal updates
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  
  if (data.type === 'price_drop') {
    console.log(`Price dropped to $${data.new_price}!`);
  }
  
  if (data.type === 'inventory_low') {
    console.log(`Only ${data.inventory_left} left!`);
  }
};
```

---

## 🎯 User Journeys Implementation

### Journey 1: "Tell me what I should book"

**User Input**: "I've got Oct 25–27, SFO to anywhere warm, total budget $1,000 for two."

**System Flow**:
1. Parse intent → Extract: dates, origin, budget, preferences
2. Query deals → Filter: warm destinations, within budget
3. Build bundles → Combine flights + hotels
4. Score bundles → Rank by fit score
5. Generate explanations → "Why this pick works for you"
6. Return top 3 bundles

### Journey 2: "Refine without starting over"

**User Input**: "Make it pet-friendly and avoid red-eye flights."

**System Flow**:
1. Load session context → Previous search criteria
2. Add constraints → pet_friendly=true, no_redeye=true
3. Re-filter bundles → Apply new constraints
4. Highlight changes → "+ $38, earlier departure"
5. Return updated bundles

### Journey 3: "Keep an eye on it"

**User Input**: "Track this Miami package; alert me if it dips below $850 or inventory drops under 5 rooms."

**System Flow**:
1. Create watch record → Save thresholds
2. Background monitor → Check every 5 minutes
3. Detect trigger → Price/inventory crosses threshold
4. Send WebSocket notification → Real-time alert
5. Update watch status → last_notified timestamp

### Journey 4: "Is this rate actually good?"

**User Input**: "Is the Marriott rate actually good?"

**System Flow**:
1. Fetch historical data → 60-day rolling average
2. Calculate comparison → Current vs average
3. Find alternatives → Similar hotels nearby
4. Generate explanation → "19% below average, $25-$60 cheaper than alternatives"

---

## 🧪 Testing

### Unit Tests

```bash
pytest tests/test_deals_agent.py -v
pytest tests/test_concierge_agent.py -v
pytest tests/test_bundle_builder.py -v
```

### Integration Tests

```bash
pytest tests/test_api.py -v
```

### Load Testing

```bash
# Install locust
pip install locust

# Run load test
locust -f tests/locustfile.py --host=http://localhost:8000
```

---

## 📊 Performance Targets

- **Response Time**: < 100ms for recommendations
- **Throughput**: 1,000 requests/second
- **Concurrent Users**: 10,000+
- **Database**: Handle 10,000 listings, 100,000 bookings
- **WebSocket**: 10,000 concurrent connections
- **Kafka**: Process 100,000 events/minute

---

## 🐳 Docker Deployment

```dockerfile
# Dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

```yaml
# docker-compose.yml addition
services:
  ai-service:
    build: ./ai-service
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=mysql+aiomysql://kayak_user:kayak_pass_2024@mysql:3306/kayak_db
      - KAFKA_BOOTSTRAP_SERVERS=kafka:9092
      - REDIS_URL=redis://redis:6379/1
    depends_on:
      - mysql
      - kafka
      - redis
    restart: always
```

---

## ✅ Implementation Checklist

- [ ] Setup Python environment
- [ ] Install dependencies
- [ ] Create database tables
- [ ] Implement Deals Agent
- [ ] Implement Concierge Agent
- [ ] Create FastAPI endpoints
- [ ] Setup Kafka integration
- [ ] Implement WebSocket handlers
- [ ] Add deal detection logic
- [ ] Build bundle builder
- [ ] Create NLP service
- [ ] Implement watch service
- [ ] Add explanation generator
- [ ] Write unit tests
- [ ] Write integration tests
- [ ] Performance testing
- [ ] Docker containerization
- [ ] Documentation
- [ ] Deployment

---

**🎉 READY TO IMPLEMENT! 🎉**

This guide provides the complete architecture and implementation details for your multi-agent AI recommendation service. Follow the steps sequentially, and you'll have a production-ready system that integrates seamlessly with your existing Kayak application.
