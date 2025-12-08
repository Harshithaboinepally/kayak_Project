# Kafka & Redis Backend Connection Troubleshooting Guide

This guide helps resolve Kafka and Redis connectivity issues in the Kayak backend service.

## 🔍 Problem Overview

The backend service fails to connect to Kafka and/or Redis, causing the application to not function properly for real-time events and caching.

### Common Symptoms:
- Backend logs show `Connection timeout` or `ECONNREFUSED` errors
- Redis connection errors
- Kafka connection errors with wrong broker address
- Services appear running but backend can't connect to them

---

## 📋 Prerequisites

Ensure you have the following installed:
- Kafka (via Homebrew or manual install)
- Redis (via Homebrew or manual install)
- Node.js and npm
- MySQL and MongoDB

---

## 🛠️ Step-by-Step Fix

### Step 1: Check if Kafka is Running

```bash
# Check if Kafka process is running
ps aux | grep kafka | grep -v grep

# If not running, start Kafka
brew services start kafka

# Verify Kafka is listening on port 9092
lsof -i :9092
```

**Expected Output:** Should see a Java process for Kafka.

---

### Step 2: Fix Kafka Configuration

Kafka might be advertising on the wrong IP address. Fix this:

```bash
# Stop Kafka
brew services stop kafka

# Update Kafka server configuration to use localhost
sed -i '' 's/advertised.listeners=PLAINTEXT:\/\/[0-9.]*:9092/advertised.listeners=PLAINTEXT:\/\/localhost:9092/' /opt/homebrew/etc/kafka/server.properties

# Start Kafka
brew services start kafka

# Wait for Kafka to fully start
sleep 8
```

**Verify Kafka is working:**

```bash
# Test Kafka connection
kafka-topics --bootstrap-server localhost:9092 --list
```

If this command returns a list of topics (or no error), Kafka is working!

---

### Step 3: Check if Redis is Running

```bash
# Test Redis connection
redis-cli ping

# Expected output: PONG
```

**If Redis is not running:**

```bash
# Start Redis
brew services start redis

# Wait a moment
sleep 2

# Test again
redis-cli ping
```

---

### Step 4: Fix Backend .env Configuration

The backend `.env` file might have the wrong Kafka broker address.

**Check current configuration:**

```bash
cd backend
cat .env | grep -E "KAFKA_BROKERS|REDIS"
```

**Fix if needed:**

```bash
# Update Kafka broker to correct port (should be 9092, NOT 29092)
sed -i '' 's/KAFKA_BROKERS=localhost:29092/KAFKA_BROKERS=localhost:9092/' .env

# Verify Redis configuration
# Should show:
# REDIS_HOST=localhost
# REDIS_PORT=6379
```

**Your .env should contain:**

```env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
KAFKA_BROKERS=localhost:9092
```

---

### Step 5: Restart Backend Service

```bash
# Find backend process
lsof -ti:5001

# Kill the process (replace PID with the actual process ID)
kill $(lsof -ti:5001)

# Wait a moment
sleep 2

# Restart backend
cd backend
npm start
```

**Wait 5-10 seconds for services to connect.**

---

## ✅ Verification

### Check Backend Logs

You should see these success messages in the backend console:

```
✅ MySQL Connected Successfully
✅ MongoDB Connected Successfully
✅ Redis Connected Successfully
✅ Redis Client Ready
✅ Kafka Producer Connected
✅ Kafka Consumer Connected
========================================
🚀 Admin Service running on port 5001
📝 Environment: development
🔗 Health check: http://localhost:5001/health
========================================
```

### Test Backend Health

```bash
curl http://localhost:5001/health
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Admin service is running",
  "timestamp": "2025-12-07T06:16:33.849Z",
  "version": "2.0.0"
}
```

---

## 🧪 Test Kafka Connection (Optional)

Create a test script to verify Kafka is working with your backend configuration:

**File: `backend/test-kafka-connection.js`**

```javascript
const { Kafka } = require('kafkajs');

const kafka = new Kafka({
  clientId: 'test-client',
  brokers: ['localhost:9092']
});

async function testKafka() {
  try {
    const admin = kafka.admin();
    await admin.connect();
    console.log('✅ Kafka Connected!');
    
    const topics = await admin.listTopics();
    console.log(`✅ Found ${topics.length} topics:`, topics.slice(0, 5).join(', '));
    
    await admin.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Kafka Error:', error.message);
    process.exit(1);
  }
}

testKafka();
```

**Run test:**

```bash
cd backend
node test-kafka-connection.js
```

---

## 🧪 Test Redis Connection (Optional)

**File: `backend/test-redis-connection.js`**

```javascript
const redis = require('redis');

async function testRedis() {
  try {
    const client = redis.createClient({
      host: 'localhost',
      port: 6379
    });
    
    await client.connect();
    console.log('✅ Redis Connected!');
    
    await client.set('test', 'working');
    const value = await client.get('test');
    console.log(`✅ Redis Test: ${value}`);
    
    await client.del('test');
    await client.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Redis Error:', error.message);
    process.exit(1);
  }
}

testRedis();
```

**Run test:**

```bash
cd backend
node test-redis-connection.js
```

---

## 🚨 Common Errors & Solutions

### Error: "Connection timeout" or "ECONNREFUSED" for Kafka

**Cause:** Kafka is not running or using wrong port.

**Solution:**
1. Restart Kafka: `brew services restart kafka`
2. Check `.env` has `KAFKA_BROKERS=localhost:9092` (NOT 29092)
3. Wait 5-10 seconds after starting Kafka before starting backend

---

### Error: "Could not connect to Redis at 127.0.0.1:6379"

**Cause:** Redis is not running.

**Solution:**
```bash
brew services start redis
sleep 2
redis-cli ping  # Should return PONG
```

---

### Error: "This server does not host this topic-partition"

**Cause:** Kafka advertised.listeners using IP address instead of localhost.

**Solution:**
```bash
brew services stop kafka
sed -i '' 's/advertised.listeners=PLAINTEXT:\/\/[0-9.]*:9092/advertised.listeners=PLAINTEXT:\/\/localhost:9092/' /opt/homebrew/etc/kafka/server.properties
brew services start kafka
sleep 8
```

---

### Backend starts but shows no Kafka/Redis connection messages

**Cause:** Backend cached old configuration or process still running.

**Solution:**
```bash
# Force kill backend
kill -9 $(lsof -ti:5001)

# Clear node modules cache (if needed)
cd backend
rm -rf node_modules/.cache

# Restart
npm start
```

---

## 📁 Important File Locations

### Kafka Configuration:
- **Homebrew:** `/opt/homebrew/etc/kafka/server.properties`
- **Logs:** `/opt/homebrew/Cellar/kafka/*/libexec/logs/`

### Redis Configuration:
- **Homebrew:** `/opt/homebrew/etc/redis.conf`

### Backend Configuration:
- **Environment:** `backend/.env`
- **Kafka Config:** `backend/src/config/kafka.js`
- **Redis Config:** `backend/src/config/redis.js`
- **Server:** `backend/src/server.js`

---

## 🔧 Manual Service Management

### Start all services:

```bash
# Start Kafka
brew services start kafka

# Start Redis
brew services start redis

# Start MySQL
brew services start mysql

# Start MongoDB
brew services start mongodb-community

# Wait for services to initialize
sleep 5

# Start Backend
cd backend
npm start
```

### Stop all services:

```bash
brew services stop kafka
brew services stop redis
brew services stop mysql
brew services stop mongodb-community
kill $(lsof -ti:5001)  # Backend
```

---

## 📊 Service Status Check

```bash
# Check all Homebrew services
brew services list

# Check ports
lsof -i :9092  # Kafka
lsof -i :6379  # Redis
lsof -i :3306  # MySQL
lsof -i :27017 # MongoDB
lsof -i :5001  # Backend
```

---

## ✅ Success Checklist

- [ ] Kafka is running on port 9092
- [ ] Redis is running on port 6379
- [ ] Backend `.env` has `KAFKA_BROKERS=localhost:9092`
- [ ] Backend `.env` has `REDIS_HOST=localhost` and `REDIS_PORT=6379`
- [ ] Kafka `advertised.listeners` uses `localhost:9092`
- [ ] Backend logs show "✅ Kafka Producer Connected"
- [ ] Backend logs show "✅ Redis Connected Successfully"
- [ ] Health check endpoint returns success: `http://localhost:5001/health`

---

## 🆘 Still Having Issues?

If issues persist after following this guide:

1. **Check Service Logs:**
   ```bash
   # Kafka logs
   tail -100 /opt/homebrew/Cellar/kafka/*/libexec/logs/server.log
   
   # Redis logs
   brew services info redis
   ```

2. **Restart Everything:**
   ```bash
   brew services restart kafka
   brew services restart redis
   kill $(lsof -ti:5001)
   cd backend && npm start
   ```

3. **Verify Network:**
   ```bash
   # Test if ports are accessible
   nc -zv localhost 9092  # Kafka
   nc -zv localhost 6379  # Redis
   ```

---

## 📝 Notes

- **Port 29092** is typically for Docker containers. Local Kafka uses **9092**.
- Always wait 5-10 seconds after starting Kafka before connecting.
- Redis connects almost instantly.
- Backend will retry connections automatically, but it's best to have services running before starting backend.

---

## 🎯 Quick Fix Command (All-in-One)

If you want to fix everything at once:

```bash
# Stop services
brew services stop kafka
kill $(lsof -ti:5001) 2>/dev/null

# Fix Kafka config
sed -i '' 's/advertised.listeners=PLAINTEXT:\/\/[0-9.]*:9092/advertised.listeners=PLAINTEXT:\/\/localhost:9092/' /opt/homebrew/etc/kafka/server.properties

# Fix backend .env
cd /path/to/backend
sed -i '' 's/KAFKA_BROKERS=localhost:29092/KAFKA_BROKERS=localhost:9092/' .env

# Start services
brew services start kafka
brew services start redis

# Wait for Kafka to initialize
sleep 10

# Start backend
npm start
```

Replace `/path/to/backend` with your actual backend path.

---

**Last Updated:** December 2025  
**Version:** 1.0  
**Tested On:** macOS with Homebrew installations

