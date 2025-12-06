# 🚀 START KAFKA DEMO - Quick Guide

**Simple steps to start and test the Kafka-first architecture**

---

## ✅ SERVICES NOW RUNNING

```bash
docker ps
```

You should see:
- ✅ kayak-mysql
- ✅ kayak-kafka
- ✅ kayak-zookeeper
- ✅ kayak-redis

---

## 🎯 NEXT STEPS

### **Step 1: Start Backend (Terminal 1)**

```bash
cd /Users/spartan/jottx-kayak/backend/src
node server.js
```

Wait for:
```
✓ Connected to MySQL
✓ Connected to Redis
✓ Connected to Kafka
🚀 Admin Service running on port 5001
```

---

### **Step 2: Start Booking Consumer (Terminal 2)**

```bash
cd /Users/spartan/jottx-kayak/booking-consumer
node index.js
```

Wait for:
```
✓ Connected to MySQL database
✓ Connected to Kafka
✓ Subscribed to booking-requests topic
🚀 Booking Consumer Service is running...
   Waiting for booking requests...
```

---

### **Step 3: Test Booking (Terminal 3)**

```bash
cd /Users/spartan/jottx-kayak

# Get a real user and flight from database
USER_ID=$(docker exec kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db -sN -e "SELECT user_id FROM users LIMIT 1")
FLIGHT_ID=$(docker exec kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db -sN -e "SELECT flight_id FROM flights WHERE available_seats > 0 LIMIT 1")

# Send booking request
curl -X POST http://localhost:5001/api/traveler/bookings/flight \
  -H "Content-Type: application/json" \
  -d "{
    \"user_id\": $USER_ID,
    \"flight_id\": \"$FLIGHT_ID\",
    \"passengers\": 2,
    \"payment\": {\"method\": \"credit_card\", \"amount\": 599.98}
  }"
```

---

## 📊 WHAT TO EXPECT

### **1. API Response (Immediate)**
```json
{
  "success": true,
  "request_id": "REQ1733123456789_abc123",
  "status": "processing",
  "message": "Booking request received and queued for processing",
  "estimated_time": "2-5 seconds"
}
```

### **2. Consumer Logs (Terminal 2 - 2-5 seconds later)**
```
======================================================================
📨 Received booking request: REQ1733123456789_abc123
   Type: flight
   User: 1
======================================================================

📝 Processing flight booking: REQ1733123456789_abc123
   User: 1, Flight: ua-1234, Passengers: 2

✅ Booking successful: BK1733123460000
✅ Published success to booking-confirmed topic
```

### **3. Verify in Database**
```bash
docker exec kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db \
  -e "SELECT * FROM bookings ORDER BY created_at DESC LIMIT 1;"
```

---

## 🎤 FOR PROFESSOR DEMO

### **Show This Flow:**

1. **Terminal 1 (Backend):** Running, waiting for requests
2. **Terminal 2 (Consumer):** Running, waiting for Kafka messages
3. **Terminal 3 (You):** Send curl request

### **Explain While Showing:**

> "When I send this booking request, the backend acts as a **Kafka producer** and publishes the request to the `booking-requests` topic. You can see it returns immediately with status 'processing'.
>
> Now watch Terminal 2 - the **Booking Consumer** picks up the message from Kafka, processes the database transaction, and publishes the result to the `booking-confirmed` topic.
>
> This demonstrates true producer-consumer architecture: the backend doesn't wait for the database, it publishes to Kafka and responds immediately. The consumer processes asynchronously."

### **Show the Result:**

```bash
# Show booking in database
docker exec kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db \
  -e "SELECT booking_id, user_id, status, total_price FROM bookings ORDER BY created_at DESC LIMIT 1;"
```

---

## 🐛 TROUBLESHOOTING

### **If backend won't start:**
```bash
# Check if port 5001 is in use
lsof -i :5001

# Kill if needed
kill -9 <PID>
```

### **If consumer won't start:**
```bash
# Check Kafka is running
docker ps | grep kafka

# Check Kafka logs
docker logs kayak-kafka
```

### **If no users/flights in database:**
```bash
# Seed database
cd /Users/spartan/jottx-kayak/backend
node scripts/seedData.js
```

---

## ✅ SUCCESS CRITERIA

You know it's working when:

- ✅ Backend responds with 202 Accepted
- ✅ Consumer logs show "Booking successful"
- ✅ Database has the new booking
- ✅ No errors in any terminal

---

**🚀 READY TO DEMO! 🚀**

This properly showcases Kafka's producer-consumer pattern!
