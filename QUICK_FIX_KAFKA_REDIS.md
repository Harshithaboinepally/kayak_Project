# Quick Fix Guide - Kafka & Redis Connection Issues

## 🚨 TL;DR - Fast Fix

```bash
# 1. Fix Kafka configuration
brew services stop kafka
sed -i '' 's/advertised.listeners=PLAINTEXT:\/\/[0-9.]*:9092/advertised.listeners=PLAINTEXT:\/\/localhost:9092/' /opt/homebrew/etc/kafka/server.properties
brew services start kafka

# 2. Fix backend .env
cd backend
sed -i '' 's/KAFKA_BROKERS=localhost:29092/KAFKA_BROKERS=localhost:9092/' .env

# 3. Start Redis
brew services start redis

# 4. Restart backend
kill $(lsof -ti:5001)
sleep 3
npm start
```

---

## 🔍 Quick Diagnostics

### Check if services are running:
```bash
redis-cli ping                                    # Should return: PONG
kafka-topics --bootstrap-server localhost:9092 --list  # Should list topics
curl http://localhost:5001/health                 # Should return JSON
```

### Check correct ports:
```bash
lsof -i :9092   # Kafka (NOT 29092)
lsof -i :6379   # Redis
lsof -i :5001   # Backend
```

---

## ⚙️ Backend .env File (Must Have)

```env
# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Kafka Configuration
KAFKA_BROKERS=localhost:9092
KAFKA_CLIENT_ID=admin-service
KAFKA_GROUP_ID=admin-consumer-group
```

**⚠️ Common Mistake:** Using `localhost:29092` instead of `localhost:9092`

---

## ✅ Expected Backend Startup Logs

```
✅ MySQL Connected Successfully
✅ MongoDB Connected Successfully
✅ Redis Connected Successfully
✅ Redis Client Ready
✅ Kafka Producer Connected
✅ Kafka Consumer Connected
🚀 Admin Service running on port 5001
```

**If you don't see these, something is wrong!**

---

## 🐛 Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| `Connection timeout localhost:29092` | Wrong port in .env | Change to `9092` |
| `ECONNREFUSED 127.0.0.1:6379` | Redis not running | `brew services start redis` |
| `This server does not host this topic-partition` | Kafka advertised.listeners wrong | Fix server.properties |
| `Backend starts but no Kafka logs` | Old process still running | `kill -9 $(lsof -ti:5001)` |

---

## 📞 Help Your AI Debug

Give this to your AI model:

```
I have Kafka and Redis connection issues in my Node.js backend.

Current Setup:
- Backend Port: 5001
- Kafka should be on: localhost:9092 (NOT 29092)
- Redis should be on: localhost:6379
- Using kafkajs library
- Using redis v4+ library

Symptoms:
[Paste your error logs here]

Backend .env configuration:
[Paste your KAFKA_BROKERS and REDIS settings]

Please help me:
1. Verify services are running
2. Fix configuration files
3. Restart services in correct order
4. Verify connections are working
```

---

## 🎯 Service Start Order (Important!)

```bash
# 1. Start infrastructure services
brew services start redis     # Fast startup
brew services start kafka     # Takes 5-10 seconds

# 2. Wait for Kafka to fully initialize
sleep 10

# 3. Start backend
cd backend
npm start

# Backend will connect to Kafka & Redis automatically
```

**Never start backend before Kafka is fully initialized!**

---

## 🧪 Test Scripts

### Test Kafka (save as test-kafka.js):
```javascript
const { Kafka } = require('kafkajs');
const kafka = new Kafka({ clientId: 'test', brokers: ['localhost:9092'] });

(async () => {
  const admin = kafka.admin();
  await admin.connect();
  console.log('✅ Kafka OK');
  await admin.disconnect();
})();
```

### Test Redis (save as test-redis.js):
```javascript
const redis = require('redis');
(async () => {
  const client = redis.createClient({ url: 'redis://localhost:6379' });
  await client.connect();
  console.log('✅ Redis OK');
  await client.disconnect();
})();
```

Run: `node test-kafka.js && node test-redis.js`

---

## 🔄 Full Reset (Nuclear Option)

If nothing works, reset everything:

```bash
# Stop everything
brew services stop kafka
brew services stop redis
kill -9 $(lsof -ti:5001)

# Clean Kafka data (CAUTION: Deletes all topics/messages)
rm -rf /opt/homebrew/var/lib/kafka-logs/*

# Fix configurations
sed -i '' 's/advertised.listeners=PLAINTEXT:\/\/[0-9.]*:9092/advertised.listeners=PLAINTEXT:\/\/localhost:9092/' /opt/homebrew/etc/kafka/server.properties

cd backend
sed -i '' 's/KAFKA_BROKERS=.*/KAFKA_BROKERS=localhost:9092/' .env

# Start fresh
brew services start kafka
brew services start redis
sleep 10
npm start
```

---

## 📱 One-Line Status Check

```bash
echo "Kafka: $(kafka-topics --bootstrap-server localhost:9092 --list &>/dev/null && echo '✅' || echo '❌')" && echo "Redis: $(redis-cli ping 2>/dev/null | grep -q PONG && echo '✅' || echo '❌')" && echo "Backend: $(curl -s http://localhost:5001/health | grep -q success && echo '✅' || echo '❌')"
```

---

**Created:** December 2025  
**For:** Kayak Travel Platform Backend  
**See:** KAFKA_REDIS_TROUBLESHOOTING.md (detailed guide)

