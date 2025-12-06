# ✅ CORRECT TEST PROCEDURE

**The right way to test the Kafka-first booking system**

---

## ❌ WHAT WENT WRONG

### **Issue 1: Consumer couldn't connect**
```
Fatal error: Error: getaddrinfo ENOTFOUND mysql
```

**Cause:** Consumer was still trying to connect to `mysql` hostname instead of `localhost`

**Status:** ✅ FIXED - `.env` file created with `DB_HOST=localhost`

### **Issue 2: User not found**
```
{"success":false,"error":"User not found"}
```

**Cause:** You used `user_id: 1` but your database has SSN-based user IDs like `"123-45-6789"`

**Solution:** Use real user IDs from the database

---

## ✅ CORRECT TEST PROCEDURE

### **Step 1: Check Backend is Running**

Backend should show:
```
✅ MySQL Connected Successfully
✅ MongoDB Connected Successfully
✅ Redis Connected Successfully
✅ Kafka Producer Connected
🚀 Admin Service running on port 5001
```

✅ **Your backend is running correctly!**

---

### **Step 2: Start Consumer (New Terminal)**

```bash
cd /Users/spartan/jottx-kayak/booking-consumer
node index.js
```

**Expected output:**
```
✓ Connected to MySQL database
✓ Connected to Kafka
✓ Subscribed to booking-requests topic
🚀 Booking Consumer Service is running...
   Waiting for booking requests...
```

**Important:** Keep this terminal open to see processing logs!

---

### **Step 3: Test with REAL Data**

**Option A: Use Test Script (Easiest)**
```bash
cd /Users/spartan/jottx-kayak
./test-real-booking.sh
```

**Option B: Manual Test**
```bash
# Get real user ID
USER_ID=$(docker exec kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db -sN -e "SELECT user_id FROM users LIMIT 1" 2>/dev/null)

# Get real flight ID  
FLIGHT_ID=$(docker exec kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db -sN -e "SELECT flight_id FROM flights WHERE available_seats > 0 LIMIT 1" 2>/dev/null)

# Send booking request
curl -X POST http://localhost:5001/api/traveler/bookings/flight \
  -H "Content-Type: application/json" \
  -d "{
    \"user_id\": \"$USER_ID\",
    \"flight_id\": \"$FLIGHT_ID\",
    \"passengers\": 2,
    \"payment\": {\"method\": \"credit_card\", \"amount\": 599.98}
  }"
```

---

## 📊 WHAT YOU SHOULD SEE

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

### **2. Consumer Terminal (2-5 seconds later)**
```
======================================================================
📨 Received booking request: REQ1733123456789_abc123
   Type: flight
   User: 123-45-6789
======================================================================

📝 Processing flight booking: REQ1733123456789_abc123
   User: 123-45-6789, Flight: aa-2025, Passengers: 2

✅ Booking successful: BK1733123460000
✅ Published success to booking-confirmed topic
```

### **3. Verify in Database**
```bash
docker exec kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db \
  -e "SELECT booking_id, user_id, booking_type, status, total_price FROM bookings ORDER BY created_at DESC LIMIT 1;"
```

---

## 🎯 YOUR DATABASE HAS

**Users (SSN-based IDs):**
- `123-45-6789` - test.ssn@example.com
- `143-45-9080` - lisa.a@example.com
- `227-52-9973` - sarah.j@example.com
- `345-67-8901` - n@gmail.com
- `393-62-5879` - t2@gmail.com

**Flights:**
- `aa-2025` - American Airlines (45 seats)
- `aa-5678` - American Airlines (45 seats)
- `ba-2029` - British Airways (25 seats)

---

## 🐛 TROUBLESHOOTING

### **Consumer still says "ENOTFOUND mysql"**

**Solution:**
```bash
# Make sure .env exists
cat /Users/spartan/jottx-kayak/booking-consumer/.env

# Should show:
# DB_HOST=localhost
# DB_USER=kayak_user
# DB_PASSWORD=kayak_pass_2024
# DB_NAME=kayak_db

# Restart consumer
cd /Users/spartan/jottx-kayak/booking-consumer
node index.js
```

### **Backend says "User not found"**

**Solution:** Don't use `user_id: 1`. Use real SSN-based IDs:
```bash
# Get a real user ID
docker exec kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db \
  -sN -e "SELECT user_id FROM users LIMIT 1"
```

### **Consumer not processing messages**

**Check:**
1. Consumer is running (check terminal)
2. Kafka is running: `docker ps | grep kafka`
3. Consumer subscribed to topic (check logs for "Subscribed to booking-requests")

---

## ✅ COMPLETE TEST FLOW

**Terminal 1 - Backend (Already Running):**
```
🚀 Admin Service running on port 5001
```

**Terminal 2 - Consumer (Start This):**
```bash
cd /Users/spartan/jottx-kayak/booking-consumer
node index.js
```

**Terminal 3 - Test (Run This):**
```bash
cd /Users/spartan/jottx-kayak
./test-real-booking.sh
```

**Watch Terminal 2 for processing logs!**

---

## 🎤 FOR PROFESSOR DEMO

**Show all 3 terminals side by side:**

1. **Terminal 1 (Backend):** Shows API request received
2. **Terminal 2 (Consumer):** Shows Kafka message processing
3. **Terminal 3 (You):** Send test request

**Explain:**
> "The backend receives the request, validates it, publishes to Kafka, and returns immediately with 202 Accepted. The consumer picks up the message from Kafka, processes the booking with a database transaction, and publishes the result. This demonstrates true producer-consumer architecture with asynchronous processing."

---

## 📋 CHECKLIST

Before testing:
- [ ] Backend running on port 5001
- [ ] Consumer running and subscribed to Kafka
- [ ] MySQL container running
- [ ] Kafka container running
- [ ] Using real user IDs from database
- [ ] Using real flight IDs from database

---

**🚀 NOW YOU'RE READY TO TEST CORRECTLY! 🚀**
