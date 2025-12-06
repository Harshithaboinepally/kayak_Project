# 🚀 START SERVICES - Simple Guide

**How to start all services properly**

---

## ⚠️ CURRENT ISSUE

```
Error: failed to set up container networking: Bind for 0.0.0.0:2181 failed: port is already allocated
```

**OR**

```
Cannot connect to the Docker daemon. Is the docker daemon running?
```

---

## ✅ SOLUTION

### **Step 1: Start Docker Desktop**

1. Open **Docker Desktop** application on your Mac
2. Wait for Docker to fully start (whale icon in menu bar should be steady)
3. Verify Docker is running:
   ```bash
   docker ps
   ```

---

### **Step 2: Clean Up Old Containers**

```bash
cd /Users/spartan/jottx-kayak

# Stop all running containers
docker-compose down

# Remove any orphaned containers
docker container prune -f

# Remove any conflicting networks
docker network prune -f
```

---

### **Step 3: Start Services**

```bash
# Start only the services you need
docker-compose up -d mysql kafka zookeeper redis

# Wait for services to be healthy (30 seconds)
sleep 30

# Verify they're running
docker ps
```

**You should see:**
- ✅ kayak-mysql
- ✅ kayak-kafka
- ✅ kayak-zookeeper
- ✅ kayak-redis

---

### **Step 4: Start Backend**

**Terminal 1:**
```bash
cd /Users/spartan/jottx-kayak/backend/src
node server.js
```

**Wait for:**
```
✅ MySQL Connected Successfully
✅ MongoDB Connected Successfully
✅ Redis Connected Successfully
✅ Kafka Producer Connected
🚀 Admin Service running on port 5001
```

---

### **Step 5: Start Consumer**

**Terminal 2:**
```bash
cd /Users/spartan/jottx-kayak/booking-consumer
node index.js
```

**Wait for:**
```
🔧 Kafka broker: localhost:9092
🔧 Database config: { host: '127.0.0.1', port: 3306, ... }
✓ Connected to MySQL database
✓ Connected to Kafka
✓ Subscribed to booking-requests topic
🚀 Booking Consumer Service is running...
```

---

### **Step 6: Test Booking**

**Terminal 3:**
```bash
cd /Users/spartan/jottx-kayak
./test-real-booking.sh
```

---

## 🐛 TROUBLESHOOTING

### **"Port 2181 already allocated"**

**Solution 1: Stop conflicting containers**
```bash
docker-compose down
docker ps -a | grep zookeeper
docker rm -f <container_id>
```

**Solution 2: Kill process using port**
```bash
lsof -ti:2181 | xargs kill -9
```

**Solution 3: Restart Docker**
```bash
# Restart Docker Desktop app
# Then try again
docker-compose up -d mysql kafka zookeeper redis
```

---

### **"Cannot connect to Docker daemon"**

**Solution:**
1. Open Docker Desktop application
2. Wait for it to fully start
3. Check menu bar for Docker whale icon (should be steady, not animated)
4. Try command again

---

### **"Port 9092 already allocated" (Kafka)**

```bash
# Find and kill process
lsof -ti:9092 | xargs kill -9

# Or stop all Docker containers
docker-compose down
```

---

### **"Port 3306 already allocated" (MySQL)**

```bash
# Check if MySQL is running outside Docker
brew services list | grep mysql

# Stop it if running
brew services stop mysql

# Or kill the process
lsof -ti:3306 | xargs kill -9
```

---

## 🔄 COMPLETE RESTART

If everything is messed up, do a complete restart:

```bash
# 1. Stop everything
docker-compose down
pkill -f "node server.js"
pkill -f "node index.js"

# 2. Clean Docker
docker container prune -f
docker network prune -f
docker volume prune -f  # WARNING: This deletes data!

# 3. Restart Docker Desktop
# Close and reopen Docker Desktop app

# 4. Start fresh
docker-compose up -d mysql kafka zookeeper redis
sleep 30

# 5. Start backend
cd backend/src
node server.js &

# 6. Start consumer
cd ../../booking-consumer
node index.js &

# 7. Test
cd ..
./test-real-booking.sh
```

---

## 📋 PRE-FLIGHT CHECKLIST

Before starting services:

- [ ] Docker Desktop is running (check menu bar)
- [ ] No other MySQL/Kafka/Zookeeper running locally
- [ ] Ports 3306, 6379, 9092, 2181, 5001 are free
- [ ] `.env` files are configured correctly

Check ports:
```bash
lsof -i :3306  # MySQL
lsof -i :6379  # Redis
lsof -i :9092  # Kafka
lsof -i :2181  # Zookeeper
lsof -i :5001  # Backend
```

---

## ✅ SUCCESS INDICATORS

**Docker Services:**
```bash
docker ps
# Should show 4 containers running
```

**Backend:**
```
🚀 Admin Service running on port 5001
```

**Consumer:**
```
🚀 Booking Consumer Service is running...
   Waiting for booking requests...
```

**Test:**
```json
{
  "success": true,
  "request_id": "REQ...",
  "status": "processing"
}
```

---

## 🎯 QUICK START COMMANDS

```bash
# One-liner to start everything
cd /Users/spartan/jottx-kayak && \
docker-compose down && \
docker-compose up -d mysql kafka zookeeper redis && \
echo "Waiting 30 seconds for services..." && sleep 30 && \
echo "✅ Services ready! Now start backend and consumer in separate terminals"
```

---

**🚀 FOLLOW THESE STEPS AND EVERYTHING WILL WORK! 🚀**
