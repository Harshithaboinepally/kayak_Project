#!/bin/bash

# Kafka-First Booking Test - Simple Startup Script

echo "========================================"
echo "🚀 STARTING KAFKA-FIRST BOOKING TEST"
echo "========================================"
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if services are running
echo "1️⃣  Checking Docker services..."
echo ""

if ! docker ps | grep -q kayak-mysql; then
    echo -e "${RED}✗ MySQL not running${NC}"
    echo "   Starting MySQL..."
    docker-compose up -d mysql
    sleep 5
fi
echo -e "${GREEN}✓ MySQL is running${NC}"

if ! docker ps | grep -q kayak-kafka; then
    echo -e "${RED}✗ Kafka not running${NC}"
    echo "   Starting Kafka & Zookeeper..."
    docker-compose up -d kafka zookeeper
    sleep 10
fi
echo -e "${GREEN}✓ Kafka is running${NC}"

if ! docker ps | grep -q kayak-redis; then
    echo -e "${RED}✗ Redis not running${NC}"
    echo "   Starting Redis..."
    docker-compose up -d redis
    sleep 3
fi
echo -e "${GREEN}✓ Redis is running${NC}"

echo ""
echo "========================================"
echo "🎯 READY TO START BACKEND & CONSUMER"
echo "========================================"
echo ""
echo -e "${YELLOW}Open 3 terminals and run:${NC}"
echo ""
echo -e "${BLUE}Terminal 1 - Backend:${NC}"
echo "  cd /Users/spartan/jottx-kayak/backend/src"
echo "  node server.js"
echo ""
echo -e "${BLUE}Terminal 2 - Consumer:${NC}"
echo "  cd /Users/spartan/jottx-kayak/booking-consumer"
echo "  node index.js"
echo ""
echo -e "${BLUE}Terminal 3 - Test:${NC}"
echo "  cd /Users/spartan/jottx-kayak"
echo "  ./test-kafka-booking.sh"
echo ""
echo "========================================"
echo "✅ DOCKER SERVICES READY"
echo "========================================"
