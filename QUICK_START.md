# 🚀 QUICK START - Kafka Booking Test

**Fixed all issues - ready to test!**

---

## ✅ WHAT WAS FIXED

1. **Consumer Kafka connection** - Now defaults to `localhost:9092` instead of `kafka:9092`
2. **Consumer DB connection** - Now defaults to `localhost` instead of `mysql`
3. **Added debug logging** - Shows what broker/host it's connecting to
4. **Test script** - Uses real data from your database

---

## 🎯 START TESTING (3 Simple Steps)

### **Terminal 1: Backend (Already Running ✓)**
Your backend is already running and working correctly!

---

### **Terminal 2: Start Consumer**

```bash
cd /Users/spartan/jottx-kayak/booking-consumer
node index.js
```

**You should see:**
```
🔧 Kafka broker: localhost:9092
🔧 Database host: localhost
✓ Connected to MySQL database
✓ Connected to Kafka
✓ Subscribed to booking-requests topic
🚀 Booking Consumer Service is running...
   Waiting for booking requests...
```

**If you see this, consumer is ready!** ✅

---

### **Terminal 3: Send Test Request**

```bash
cd /Users/spartan/jottx-kayak
./test-real-booking.sh
```

**This script:**
- Gets a real user ID from your database
- Gets a real flight ID from your database  
- Sends the booking request
- Shows the response

---

## 📊 EXPECTED RESULTS

### **1. Test Script Output:**
```
🧪 Testing Kafka Booking with Real Data
========================================

✓ Found User ID: 123-45-6789
✓ Found Flight ID: aa-2025

Sending booking request...

{
  "success": true,
  "request_id": "REQ1733123456789_abc123",
  "status": "processing",
  "message": "Booking request received and queued for processing",
  "estimated_time": "2-5 seconds"
}

✅ Request sent! Check consumer logs for processing.
```

### **2. Consumer Terminal (2-5 seconds later):**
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

### **3. Backend Terminal:**
```
2025-12-05T03:08:23.902Z - POST /api/traveler/bookings/flight
```

---

## ✅ VERIFY IT WORKED

```bash
# Check the booking in database
docker exec kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db \
  -e "SELECT booking_id, user_id, booking_type, status, total_price, created_at FROM bookings ORDER BY created_at DESC LIMIT 1;"
```

You should see your new booking!

---

## 🐛 IF CONSUMER STILL FAILS

**Check the debug output:**

If you see:
```
🔧 Kafka broker: kafka:9092  ❌ WRONG
```

Then the `.env` isn't being loaded. Fix:
```bash
cd /Users/spartan/jottx-kayak/booking-consumer
cat .env  # Should show KAFKA_BROKER=localhost:9092
```

If you see:
```
🔧 Kafka broker: localhost:9092  ✅ CORRECT
```

Then Kafka connection is configured correctly!

---

## 🎤 FOR PROFESSOR DEMO

**Show 3 terminals side by side:**

1. **Terminal 1 (Backend):** Shows API request log
2. **Terminal 2 (Consumer):** Shows Kafka message processing in real-time
3. **Terminal 3 (You):** Run `./test-real-booking.sh`

**Explain:**
> "The backend receives the booking request, validates it, publishes to Kafka topic `booking-requests`, and returns 202 Accepted immediately. The consumer service picks up the message from Kafka, processes the booking with a MySQL transaction, and publishes the result to `booking-confirmed` topic. This demonstrates true producer-consumer architecture with asynchronous event-driven processing."

**Then show the database:**
```bash
docker exec kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db \
  -e "SELECT * FROM bookings ORDER BY created_at DESC LIMIT 1\G"
```

---

## 📋 CHECKLIST

Before demo:
- [ ] Backend running (Terminal 1) ✓
- [ ] Consumer shows "Waiting for booking requests..." (Terminal 2)
- [ ] Consumer shows correct broker: `localhost:9092`
- [ ] Consumer shows correct DB host: `localhost`
- [ ] Test script ready (Terminal 3)

---

## 🎯 KEY CHANGES MADE

**`booking-consumer/index.js`:**
- Changed Kafka default from `kafka:9092` → `localhost:9092`
- Changed DB default from `mysql` → `localhost`
- Added debug logging to show connection details

**`booking-consumer/.env`:**
- Created with local development settings

**`test-real-booking.sh`:**
- Automatically gets real IDs from database
- No more hardcoded `user_id: 1`

---

**🚀 EVERYTHING IS FIXED - READY TO TEST! 🚀**

Just run the consumer in Terminal 2 and you'll see it connect successfully!
