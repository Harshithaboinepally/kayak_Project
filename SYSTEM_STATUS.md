# Kayak Platform - System Status & Testing Guide

**Last Updated:** December 1, 2025

## ✅ Current System Status

### Backend Services (Docker)
All running and healthy on `http://localhost:5001`:

```bash
✅ kayak-mysql          - Port 3306  (healthy)
✅ kayak-mongodb        - Port 27018 (healthy)
✅ kayak-redis          - Port 6379  (healthy)
✅ kayak-zookeeper      - Port 2181  (healthy)
✅ kayak-admin-backend  - Port 5001  (healthy)
⚠️  kayak-kafka         - Not started (port conflict, non-blocking)
```

**Health Check:** `http://localhost:5001/health` ✅ Returns JSON

### Frontend Applications

**Admin Frontend** - `http://localhost:3000`
- Status: Ready to start
- Base URL: `http://localhost:5001/api/admin`
- Credentials: `superadmin@kayak.com` / `Admin@123`

**Traveler Frontend** - `http://localhost:3001`
- Status: Ready to start
- Base URL: `http://localhost:5001/api/admin`
- Auth: localStorage-based demo auth

---

## 🔧 Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    KAYAK PLATFORM                            │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Admin UI (3000)              Traveler UI (3001)            │
│       │                              │                       │
│       └──────────┬───────────────────┘                       │
│                  │                                           │
│                  ▼                                           │
│         Backend API (5001)                                   │
│         /api/admin/*                                         │
│                  │                                           │
│       ┌──────────┼──────────┐                               │
│       │          │           │                               │
│       ▼          ▼           ▼                               │
│    MySQL     MongoDB      Redis                             │
│   (3306)     (27018)     (6379)                             │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔗 Route Consistency Verification

### Backend Routes (`backend/src/server.js`)
```javascript
app.use('/api/admin/auth', authRoutes);
app.use('/api/admin/listings', listingsRoutes);
app.use('/api/admin/users', usersRoutes);
app.use('/api/admin/billing', billingRoutes);
app.use('/api/admin/analytics', analyticsRoutes);
```

### Listings Routes (`backend/src/routes/listingsRoutes.js`)
```javascript
// Public GET routes (for traveler frontend)
router.get('/flights', listingsController.getAllFlights);
router.get('/hotels', listingsController.getAllHotels);
router.get('/cars', listingsController.getAllCars);

// Protected POST routes (for admin only)
router.post('/flight', authenticate, authorize('super_admin', 'admin'), listingsController.addFlight);
router.post('/hotel', authenticate, authorize('super_admin', 'admin'), listingsController.addHotel);
router.post('/car', authenticate, authorize('super_admin', 'admin'), listingsController.addCar);
```

### Admin Frontend API (`frontend/src/services/api.js`)
```javascript
const API_BASE_URL = 'http://localhost:5001/api/admin';

export const listingsAPI = {
  addFlight: (data) => api.post('/listings/flight', data),
  addHotel: (data) => api.post('/listings/hotel', data),
  addCar: (data) => api.post('/listings/car', data),
  getAllFlights: () => api.get('/listings/flights'),
  getAllHotels: () => api.get('/listings/hotels'),
  getAllCars: () => api.get('/listings/cars'),
};
```

### Traveler Frontend API (`traveler-frontend/src/services/api.js`)
```javascript
const API_BASE_URL = 'http://localhost:5001/api/admin';

export const listingsAPI = {
  getAllFlights: () => api.get('/listings/flights'),
  getAllHotels: () => api.get('/listings/hotels'),
  getAllCars: () => api.get('/listings/cars'),
};
```

**✅ All routes are consistent and properly configured!**

---

## 🔄 Data Flow: Admin → Database → Traveler

### How Listings Flow Through the System

1. **Admin Creates Listing**
   - Admin logs in at `http://localhost:3000`
   - Goes to Listings → Add Flight/Hotel/Car
   - Submits form → `POST /api/admin/listings/flight`
   - Backend saves to MySQL `kayak_db` database

2. **Data Stored in MySQL**
   - Table: `flights` / `hotels` / `cars`
   - Columns include: `flight_id`, `airline_name`, `departure_airport`, `arrival_airport`, etc.
   - `is_active = TRUE` by default

3. **Traveler Searches**
   - Traveler opens `http://localhost:3001`
   - Searches for flights (e.g., Chicago → Miami)
   - Frontend calls `GET /api/admin/listings/flights`
   - Backend returns all active flights from MySQL

4. **City Name Normalization** ✨ **KEY FIX**
   - Admin can enter airport codes: `ORD`, `MIA`, `LAX`, etc.
   - Traveler searches by city names: `Chicago`, `Miami`, `Los Angeles`
   - `SearchResults.js` now normalizes both:
     ```javascript
     from: normalizeCity(f.departure_airport),  // ORD → Chicago
     to: normalizeCity(f.arrival_airport),      // MIA → Miami
     ```
   - Filter matches normalized names, so listings appear correctly

5. **Traveler Sees & Books**
   - New listings appear in search results
   - Traveler can compare providers and book

---

## 🧪 End-to-End Testing Instructions

### Step 1: Start Frontend Applications

**Terminal 1 - Admin Frontend:**
```bash
cd /Users/spartan/jottx-kayak/frontend
npm start
```
Opens at `http://localhost:3000`

**Terminal 2 - Traveler Frontend:**
```bash
cd /Users/spartan/jottx-kayak/traveler-frontend
npm start
```
Opens at `http://localhost:3001`

### Step 2: Admin Creates a Flight

1. Open `http://localhost:3000/login`
2. Login with:
   - Email: `superadmin@kayak.com`
   - Password: `Admin@123`
3. Navigate to **Listings → Flights**
4. Click **Add Flight**
5. Fill in the form:
   ```
   Flight ID: CHI-MIA-001
   Airline: American Airlines
   Departure Airport: ORD
   Arrival Airport: MIA
   Departure Date/Time: [any future date]
   Arrival Date/Time: [any future date]
   Duration: 180 (minutes)
   Flight Class: Economy
   Ticket Price: 199
   Total Seats: 150
   Available Seats: 150
   ```
6. Click **Submit**
7. You should see success message

### Step 3: Verify in Database (Optional)

```bash
curl http://localhost:5001/api/admin/listings/flights
```

Should return JSON with your new flight.

### Step 4: Traveler Searches for the Flight

1. Open `http://localhost:3001`
2. On the home page:
   - Select **Flights** tab
   - Trip Type: **Round Trip** or **One Way**
   - From: `Chicago`
   - To: `Miami`
   - Select dates (optional)
3. Click **Search**
4. **✅ You should now see your flight!**
   - Flight: `CHI-MIA-001`
   - Airline: `American Airlines`
   - Route: `Chicago → Miami`
   - Price: `$199`
   - Multiple providers (Kayak Direct, Expedia, Priceline)

### Step 5: Test Booking Flow

1. Click **Compare Deals** on the flight
2. Select a provider
3. Click **Book**
4. Complete the booking form
5. Verify booking is saved

---

## 🐛 Troubleshooting

### Backend Not Responding

**Check Docker containers:**
```bash
cd /Users/spartan/jottx-kayak
docker-compose ps
```

All should show "Up" and "healthy".

**Restart backend if needed:**
```bash
docker-compose restart admin-backend
docker-compose logs admin-backend --tail=50
```

### Listings Not Showing on Traveler Side

**Verify backend has data:**
```bash
curl http://localhost:5001/api/admin/listings/flights
```

**Check browser console:**
- Open DevTools (F12)
- Look for network errors
- Verify API calls to `localhost:5001`

**Common issues:**
- ❌ Admin entered city names instead of airport codes → Use `ORD`, `MIA`, `LAX`, etc.
- ❌ Traveler searching different route → Match the departure/arrival cities
- ❌ Flight marked as inactive → Check `is_active` column in database

### Port Conflicts

If you see "port already in use":

**Check what's using the port:**
```bash
lsof -i :5001  # or :3000, :3001
```

**Stop conflicting services:**
```bash
# Stop old Airbnb containers
docker stop airbnb-backend airbnb-frontend airbnb-zookeeper airbnb-kafka

# Or kill the process
lsof -ti :5001 | xargs kill -9
```

---

## 📝 Key Code Changes Made

### 1. City Name Normalization in Traveler
**File:** `traveler-frontend/src/pages/SearchResults.js`

```javascript
// Before (didn't match):
from: f.departure_airport,  // "ORD"
to: f.arrival_airport,       // "MIA"

// After (matches search):
from: normalizeCity(f.departure_airport),  // "Chicago"
to: normalizeCity(f.arrival_airport),      // "Miami"
```

### 2. Fixed Traveler Build Errors
**File:** `traveler-frontend/src/pages/SearchResults.js`
- Moved `filteredResults` declaration outside try/catch
- Fixed scope issues

**File:** `traveler-frontend/src/pages/Login.js`
- Removed non-existent `authAPI` import
- Uses localStorage-only auth

### 3. Backend MySQL Configuration
**File:** `backend/.env`
```env
MYSQL_USER=kayak_user
MYSQL_PASSWORD=kayak_pass_2024
MYSQL_DATABASE=kayak_db
```

### 4. Docker Network Fix
**File:** `docker-compose.yml`
```yaml
networks:
  kayak-network:
    driver: bridge
    ipam:
      config:
        - subnet: 172.29.0.0/16  # Changed from 172.28.0.0/16
```

---

## 🎯 Next Steps

### Immediate Testing
1. ✅ Start both frontends
2. ✅ Create a flight in admin
3. ✅ Search for it in traveler
4. ✅ Verify it appears and can be booked

### Future Enhancements
- [ ] Add Kafka integration for real-time updates
- [ ] Implement Redis caching for listings
- [ ] Add hotel and car listing flows
- [ ] Implement billing service
- [ ] Add AI agent recommendations
- [ ] Deploy to AWS with Kubernetes

---

## 📊 Database Schema

### Flights Table
```sql
CREATE TABLE flights (
  flight_id VARCHAR(50) PRIMARY KEY,
  airline_name VARCHAR(100),
  departure_airport VARCHAR(100),
  arrival_airport VARCHAR(100),
  departure_datetime DATETIME,
  arrival_datetime DATETIME,
  duration INT,
  flight_class VARCHAR(50),
  ticket_price DECIMAL(10,2),
  total_seats INT,
  available_seats INT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Hotels Table
```sql
CREATE TABLE hotels (
  hotel_id VARCHAR(50) PRIMARY KEY,
  hotel_name VARCHAR(200),
  address VARCHAR(255),
  city VARCHAR(100),
  state VARCHAR(50),
  zip_code VARCHAR(20),
  star_rating DECIMAL(2,1),
  total_rooms INT,
  available_rooms INT,
  room_type VARCHAR(100),
  price_per_night DECIMAL(10,2),
  amenities JSON,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Cars Table
```sql
CREATE TABLE cars (
  car_id VARCHAR(50) PRIMARY KEY,
  car_type VARCHAR(100),
  company_name VARCHAR(100),
  model VARCHAR(100),
  year INT,
  transmission_type VARCHAR(50),
  seats INT,
  daily_rental_price DECIMAL(10,2),
  availability_status VARCHAR(50),
  pickup_location VARCHAR(255),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 🔐 Default Credentials

### Admin Access
- **URL:** `http://localhost:3000/login`
- **Email:** `superadmin@kayak.com`
- **Password:** `Admin@123`

### Database Access
- **MySQL Host:** `localhost:3306`
- **Username:** `kayak_user`
- **Password:** `kayak_pass_2024`
- **Database:** `kayak_db`

### MongoDB Access
- **Host:** `localhost:27018`
- **Username:** `kayak_admin`
- **Password:** `kayak_mongo_2024`
- **Database:** `kayak_analytics`

---

## 📞 Support

If you encounter any issues:

1. Check this document first
2. Review Docker logs: `docker-compose logs admin-backend`
3. Check browser console for frontend errors
4. Verify all services are running: `docker-compose ps`
5. Restart services if needed: `docker-compose restart`

**System is ready for end-to-end testing! 🚀**
