# 🚀 KAFKA QUICK TEST GUIDE

**Quick way to test the new Kafka-first architecture without Docker**

---

## ✅ WHAT WE FIXED

1. ✅ Added Kafka booking routes to backend
2. ✅ Fixed database connection issues (using mysqlPool)
3. ✅ Created Dockerfile for traveler-frontend
4. ✅ Updated server.js to include Kafka routes

---

## 🧪 QUICK TEST (Without Full Docker)

### **Option 1: Test Just the Backend with Kafka**

```bash
cd /Users/spartan/jottx-kayak

# Start only the services we need
docker-compose up -d mysql redis kafka zookeeper

# Wait for services to be ready (30 seconds)
sleep 30

# Start backend locally
cd backend/src
node server.js

# In another terminal, start booking consumer
cd /Users/spartan/jottx-kayak/booking-consumer
node index.js

# Test the booking API
curl -X POST http://localhost:5001/api/traveler/bookings/flight \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": 1,
    "flight_id": "ua-1234",
    "passengers": 2,
    "payment": {"method": "credit_card", "amount": 599.98}
  }'
```

---

## 🔧 ALTERNATIVE: Use Existing Docker Compose

If you want to use the existing docker-compose.yml (without Kafka consumer):

```bash
cd /Users/spartan/jottx-kayak

# Start existing services
docker-compose up -d

# Run booking consumer separately
cd booking-consumer
node index.js
```

---

## 📝 WHAT TO EXPECT

### **1. When you send the booking request:**

```bash
curl -X POST http://localhost:5001/api/traveler/bookings/flight \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": 1,
    "flight_id": "ua-1234",
    "passengers": 2,
    "payment": {"method": "credit_card", "amount": 599.98}
  }'
```

**Expected Response (202 Accepted):**
```json
{
  "success": true,
  "request_id": "REQ1733123456789_abc123",
  "status": "processing",
  "message": "Booking request received and queued for processing",
  "estimated_time": "2-5 seconds"
}
```

### **2. In the booking consumer logs:**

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

### **3. Check the database:**

```bash
docker exec -it kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db

SELECT * FROM bookings ORDER BY created_at DESC LIMIT 1;
```

You should see the new booking!

---

## 🐛 TROUBLESHOOTING

### **Issue: "Route not found"**

**Solution:** Make sure you restarted the backend after editing server.js

```bash
# Stop backend if running
# Restart it
cd /Users/spartan/jottx-kayak/backend/src
node server.js
```

### **Issue: "Kafka producer not ready"**

**Solution:** Wait for Kafka to fully start (takes 30-60 seconds)

```bash
# Check Kafka is running
docker ps | grep kafka

# Check Kafka logs
docker logs kayak-kafka
```

### **Issue: "User not found"**

**Solution:** Make sure you have users in the database

```bash
# Check users
docker exec -it kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db \
  -e "SELECT user_id, email FROM users LIMIT 5;"

# If no users, seed the database
cd /Users/spartan/jottx-kayak/backend
node scripts/seedData.js
```

### **Issue: "Flight not found"**

**Solution:** Make sure you have flights in the database

```bash
# Check flights
docker exec -it kayak-mysql mysql -u kayak_user -pkayak_pass_2024 kayak_db \
  -e "SELECT flight_id, airline_name FROM flights LIMIT 5;"

# Use a real flight_id from your database
```

---

## ✅ VERIFICATION CHECKLIST

Before testing:

- [ ] MySQL is running (`docker ps | grep mysql`)
- [ ] Kafka is running (`docker ps | grep kafka`)
- [ ] Backend is running (check logs for "Admin Service running on port 5001")
- [ ] Booking consumer is running (check logs for "Booking Consumer Service is running...")
- [ ] Database has users (`SELECT * FROM users LIMIT 1;`)
- [ ] Database has flights (`SELECT * FROM flights LIMIT 1;`)

---

## 🎯 MINIMAL TEST SETUP

If you just want to test the Kafka flow quickly:

```bash
# 1. Start only required services
cd /Users/spartan/jottx-kayak
docker-compose up -d mysql kafka zookeeper

# 2. Wait for startup
echo "Waiting for services to start..."
sleep 30

# 3. Start backend
cd backend/src
node server.js &
BACKEND_PID=$!

# 4. Start consumer
cd ../../booking-consumer
node index.js &
CONSUMER_PID=$!

# 5. Wait a bit
sleep 5

# 6. Test booking
curl -X POST http://localhost:5001/api/traveler/bookings/flight \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": 1,
    "flight_id": "ua-1234",
    "passengers": 2,
    "payment": {"method": "credit_card", "amount": 599.98}
  }'

# 7. Check consumer logs
# You should see the booking being processed

# 8. Cleanup
kill $BACKEND_PID $CONSUMER_PID
```

---

## 🎤 FOR PROFESSOR DEMO

**Simple 3-step demo:**

1. **Show the architecture diagram** (`KAFKA_FIRST_ARCHITECTURE.md`)

2. **Run the booking request** (show terminal with consumer logs visible)

3. **Show the result:**
   - Consumer processed it ✓
   - Database has the booking ✓
   - Kafka topics have messages ✓

**Key talking point:**
> "Backend publishes to Kafka (producer), Consumer processes from Kafka (consumer), writes to database, then publishes result back to Kafka for other consumers like email and notifications. This is true producer-consumer architecture."

---

**🚀 READY TO TEST! 🚀**
