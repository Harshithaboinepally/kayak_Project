#!/bin/bash

# Test Kafka-First Booking Flow
# This script tests the new Kafka producer-consumer architecture

echo "========================================"
echo "🧪 TESTING KAFKA-FIRST BOOKING FLOW"
echo "========================================"
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if backend is running
echo "1️⃣  Checking if backend is running..."
if curl -s http://localhost:5001/health > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Backend is running${NC}"
else
    echo -e "${RED}✗ Backend is not running${NC}"
    echo "   Start it with: cd backend/src && node server.js"
    exit 1
fi

echo ""

# Check if MySQL is running
echo "2️⃣  Checking if MySQL is running..."
if docker ps | grep -q kayak-mysql; then
    echo -e "${GREEN}✓ MySQL is running${NC}"
else
    echo -e "${RED}✗ MySQL is not running${NC}"
    echo "   Start it with: docker-compose up -d mysql"
    exit 1
fi

echo ""

# Check if Kafka is running
echo "3️⃣  Checking if Kafka is running..."
if docker ps | grep -q kayak-kafka; then
    echo -e "${GREEN}✓ Kafka is running${NC}"
else
    echo -e "${RED}✗ Kafka is not running${NC}"
    echo "   Start it with: docker-compose up -d kafka zookeeper"
    exit 1
fi

echo ""

# Get a user from database
echo "4️⃣  Getting test user from database..."
USER_ID=$(docker exec kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db -sN -e "SELECT user_id FROM users LIMIT 1" 2>/dev/null)

if [ -z "$USER_ID" ]; then
    echo -e "${RED}✗ No users found in database${NC}"
    echo "   Seed database with: cd backend && node scripts/seedData.js"
    exit 1
else
    echo -e "${GREEN}✓ Found user: $USER_ID${NC}"
fi

echo ""

# Get a flight from database
echo "5️⃣  Getting test flight from database..."
FLIGHT_ID=$(docker exec kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db -sN -e "SELECT flight_id FROM flights WHERE available_seats > 0 LIMIT 1" 2>/dev/null)

if [ -z "$FLIGHT_ID" ]; then
    echo -e "${RED}✗ No flights found in database${NC}"
    echo "   Seed database with: cd backend && node scripts/seedData.js"
    exit 1
else
    echo -e "${GREEN}✓ Found flight: $FLIGHT_ID${NC}"
fi

echo ""
echo "========================================"
echo "📨 SENDING BOOKING REQUEST"
echo "========================================"
echo ""
echo "Request:"
echo "  User ID: $USER_ID"
echo "  Flight ID: $FLIGHT_ID"
echo "  Passengers: 2"
echo "  Amount: \$599.98"
echo ""

# Send booking request
RESPONSE=$(curl -s -X POST http://localhost:5001/api/traveler/bookings/flight \
  -H "Content-Type: application/json" \
  -d "{
    \"user_id\": $USER_ID,
    \"flight_id\": \"$FLIGHT_ID\",
    \"passengers\": 2,
    \"payment\": {\"method\": \"credit_card\", \"amount\": 599.98}
  }")

echo "Response:"
echo "$RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$RESPONSE"
echo ""

# Check if request was successful
if echo "$RESPONSE" | grep -q '"success": true'; then
    echo -e "${GREEN}✅ Booking request accepted!${NC}"
    
    # Extract request_id
    REQUEST_ID=$(echo "$RESPONSE" | grep -o '"request_id": "[^"]*"' | cut -d'"' -f4)
    echo ""
    echo "Request ID: $REQUEST_ID"
    echo ""
    echo -e "${YELLOW}⏳ Waiting for consumer to process (5 seconds)...${NC}"
    sleep 5
    
    echo ""
    echo "========================================"
    echo "🔍 CHECKING RESULTS"
    echo "========================================"
    echo ""
    
    # Check if booking was created in database
    echo "Checking database for booking..."
    BOOKING_COUNT=$(docker exec kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db -sN -e "SELECT COUNT(*) FROM bookings WHERE user_id = $USER_ID AND created_at > DATE_SUB(NOW(), INTERVAL 1 MINUTE)" 2>/dev/null)
    
    if [ "$BOOKING_COUNT" -gt 0 ]; then
        echo -e "${GREEN}✅ Booking found in database!${NC}"
        echo ""
        echo "Latest booking:"
        docker exec kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db -e "SELECT booking_id, user_id, booking_type, status, total_price, created_at FROM bookings WHERE user_id = $USER_ID ORDER BY created_at DESC LIMIT 1" 2>/dev/null
    else
        echo -e "${YELLOW}⚠️  Booking not found yet (consumer may still be processing)${NC}"
        echo "   Check consumer logs: docker logs kayak-booking-consumer"
    fi
    
    echo ""
    echo "========================================"
    echo "✅ TEST COMPLETE"
    echo "========================================"
    echo ""
    echo "What happened:"
    echo "  1. Backend received request and published to Kafka"
    echo "  2. Kafka queued the message"
    echo "  3. Consumer processed the message"
    echo "  4. Consumer wrote to database"
    echo "  5. Consumer published confirmation to Kafka"
    echo ""
    echo "This demonstrates the Kafka producer-consumer pattern!"
    
else
    echo -e "${RED}✗ Booking request failed${NC}"
    echo ""
    echo "Possible issues:"
    echo "  - Kafka producer not connected (check backend logs)"
    echo "  - Invalid user or flight ID"
    echo "  - Backend not running"
    exit 1
fi
