# Kayak Travel Platform - Local Setup Guide

## Prerequisites
- **Node.js** v18+ and npm
- **MySQL** 8.0+
- **MongoDB** 6.0+
- **Git**

Optional (for full features):
- **Redis** (for caching)
- **Kafka** (for event streaming)

---

## Quick Start (5 Minutes)

### 1. Clone Repository
```bash
git clone https://github.com/aj1575/Kayak_prototype.git
cd Kayak_prototype
```

### 2. Setup MySQL Database
```bash
# Login to MySQL
mysql -u root -p

# Create database and user
CREATE DATABASE kayak_db;
CREATE USER 'kayak_user'@'localhost' IDENTIFIED BY 'kayak_pass_2024';
GRANT ALL PRIVILEGES ON kayak_db.* TO 'kayak_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;

# Import database schema
mysql -u kayak_user -pkayak_pass_2024 kayak_db < backend/scripts/init-db.sql
```

### 3. Setup MongoDB
```bash
# Start MongoDB (if not running)
brew services start mongodb-community  # macOS
# OR
sudo systemctl start mongod  # Linux

# MongoDB will auto-create collections when app runs
```

### 4. Install Dependencies
```bash
# Backend
cd backend
npm install

# Admin Frontend
cd ../frontend
npm install

# Traveler Frontend
cd ../traveler-frontend
npm install
```

### 5. Configure Environment Variables

**Backend** (`backend/.env`):
```env
PORT=5001
NODE_ENV=development

# MySQL
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=kayak_user
MYSQL_PASSWORD=kayak_pass_2024
MYSQL_DATABASE=kayak_db

# MongoDB
MONGODB_URI=mongodb://localhost:27017/kayak_travel

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production

# Optional (can skip for basic testing)
REDIS_HOST=localhost
REDIS_PORT=6379
KAFKA_BROKERS=localhost:9092
```

**Admin Frontend** (`frontend/.env`):
```env
REACT_APP_API_URL=http://localhost:5001/api
```

**Traveler Frontend** (`traveler-frontend/.env`):
```env
REACT_APP_API_URL=http://localhost:5001/api
```

### 6. Start Services

**Terminal 1 - Backend:**
```bash
cd backend
npm start
```
✅ Backend running on: http://localhost:5001

**Terminal 2 - Admin Frontend:**
```bash
cd frontend
npm start
```
✅ Admin Panel running on: http://localhost:3000

**Terminal 3 - Traveler Frontend:**
```bash
cd traveler-frontend
npm start
```
✅ Traveler Site running on: http://localhost:3001

---

## Test Login Credentials

### Admin Panel (http://localhost:3000)
```
Email: admin@kayak.com
Password: admin123
```

### Traveler Site (http://localhost:3001)
```
Email: john.doe@example.com
Password: password123

OR

Email: jane.smith@example.com
Password: password123
```

---

## Verify Setup

### 1. Check Backend Health
```bash
curl http://localhost:5001/health
# Should return: {"status":"healthy"}
```

### 2. Check Database Connection
```bash
mysql -u kayak_user -pkayak_pass_2024 kayak_db -e "SHOW TABLES;"
# Should list: users, admins, flights, hotels, cars, bookings, etc.
```

### 3. Check MongoDB
```bash
mongosh
use kayak_travel
show collections
# Should show: flightdetails, hoteldetails, cardetails, reviews
```

### 4. Test Admin Login
1. Go to http://localhost:3000
2. Login with admin credentials
3. Should see dashboard with stats

### 5. Test Traveler Site
1. Go to http://localhost:3001
2. Login with traveler credentials
3. Search for flights/hotels/cars
4. Make a test booking

---

## Common Issues & Fixes

### Issue: "Cannot connect to MySQL"
```bash
# Check MySQL is running
mysql -u root -p -e "SELECT 1;"

# Verify user exists
mysql -u root -p -e "SELECT User, Host FROM mysql.user WHERE User='kayak_user';"

# Reset password if needed
mysql -u root -p -e "ALTER USER 'kayak_user'@'localhost' IDENTIFIED BY 'kayak_pass_2024';"
```

### Issue: "Port 3000 already in use"
```bash
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9

# Or change port in package.json
PORT=3002 npm start
```

### Issue: "MongoDB connection failed"
```bash
# Start MongoDB
brew services start mongodb-community  # macOS
sudo systemctl start mongod  # Linux

# Check status
mongosh --eval "db.adminCommand('ping')"
```

### Issue: "Backend crashes on startup"
```bash
# Check logs
cd backend
npm start 2>&1 | tee error.log

# Verify .env file exists
cat .env

# Install missing dependencies
npm install
```

---

## Project Structure
```
kayak_prototype/
├── backend/              # Node.js + Express API
│   ├── src/
│   │   ├── controllers/  # Business logic
│   │   ├── routes/       # API endpoints
│   │   └── server.js     # Entry point
│   ├── scripts/
│   │   └── init-db.sql   # Database schema
│   └── .env              # Backend config
│
├── frontend/             # Admin Panel (React)
│   ├── src/
│   │   ├── pages/        # Dashboard, Users, Listings, etc.
│   │   └── services/     # API calls
│   └── .env              # Admin config
│
└── traveler-frontend/    # Traveler Site (React)
    ├── src/
    │   ├── pages/        # Home, Search, Booking, etc.
    │   └── services/     # API calls
    └── .env              # Traveler config
```

---

## Features to Test

### Admin Panel:
- ✅ Dashboard with real-time stats
- ✅ User management (view, edit, delete)
- ✅ Listings management (flights, hotels, cars)
- ✅ Add/Edit/Delete listings
- ✅ Upload images for listings
- ✅ View bookings and billing
- ✅ Analytics page

### Traveler Site:
- ✅ Search flights, hotels, cars
- ✅ Filter by price, location, dates
- ✅ View listing details with images
- ✅ Read and write reviews
- ✅ Book with date selection
- ✅ Calendar shows unavailable dates
- ✅ View booking history
- ✅ User profile management

---

## Optional: Docker Setup (Alternative)

If you prefer Docker:
```bash
# Start all services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f backend

# Stop all services
docker-compose down
```

---

## Need Help?

1. Check logs in terminal where service is running
2. Verify all environment variables are set
3. Ensure MySQL and MongoDB are running
4. Check firewall isn't blocking ports 3000, 3001, 5001
5. Clear browser cache and try again

---

## Quick Test Script

Run this to verify everything works:
```bash
#!/bin/bash
echo "Testing Kayak Setup..."

# Test Backend
echo "✓ Testing Backend..."
curl -s http://localhost:5001/health | grep -q "healthy" && echo "✓ Backend OK" || echo "✗ Backend Failed"

# Test MySQL
echo "✓ Testing MySQL..."
mysql -u kayak_user -pkayak_pass_2024 kayak_db -e "SELECT 1;" &>/dev/null && echo "✓ MySQL OK" || echo "✗ MySQL Failed"

# Test MongoDB
echo "✓ Testing MongoDB..."
mongosh --quiet --eval "db.adminCommand('ping')" &>/dev/null && echo "✓ MongoDB OK" || echo "✗ MongoDB Failed"

# Test Admin Frontend
echo "✓ Testing Admin Frontend..."
curl -s http://localhost:3000 | grep -q "Kayak" && echo "✓ Admin Frontend OK" || echo "✗ Admin Frontend Failed"

# Test Traveler Frontend
echo "✓ Testing Traveler Frontend..."
curl -s http://localhost:3001 | grep -q "Kayak" && echo "✓ Traveler Frontend OK" || echo "✗ Traveler Frontend Failed"

echo "Setup verification complete!"
```

Save as `test-setup.sh`, make executable with `chmod +x test-setup.sh`, and run with `./test-setup.sh`

---

**Setup Time: ~5 minutes** | **Ready to develop!** 🚀
