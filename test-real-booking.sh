#!/bin/bash

# Test with REAL data from database

echo "🧪 Testing Kafka Booking with Real Data"
echo "========================================"
echo ""

# Get real user ID
USER_ID=$(docker exec kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db -sN -e "SELECT user_id FROM users LIMIT 1" 2>/dev/null)
echo "✓ Found User ID: $USER_ID"

# Get real flight ID
FLIGHT_ID=$(docker exec kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db -sN -e "SELECT flight_id FROM flights WHERE available_seats > 0 LIMIT 1" 2>/dev/null)
echo "✓ Found Flight ID: $FLIGHT_ID"

echo ""
echo "Sending booking request..."
echo ""

# Send request
curl -X POST http://[::1]:5001/api/traveler/bookings/flight \
  -H "Content-Type: application/json" \
  -d "{
    \"user_id\": \"$USER_ID\",
    \"flight_id\": \"$FLIGHT_ID\",
    \"passengers\": 2,
    \"payment\": {\"method\": \"credit_card\", \"amount\": 599.98}
  }"

echo ""
echo ""
echo "✅ Request sent! Check consumer logs for processing."
