# 🏢 SERVICE-ORIENTED ARCHITECTURE

**Kayak Platform - Service Breakdown by Domain**

---

## 🎯 COMPLETE SERVICE ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           CLIENT LAYER                                   │
│                                                                           │
│  ┌────────────────────────────┐      ┌────────────────────────────┐    │
│  │     ADMIN PORTAL           │      │    TRAVELER PORTAL         │    │
│  │     (Port 3000)            │      │    (Port 3001)             │    │
│  │                            │      │                            │    │
│  │  • User Management         │      │  • User Registration       │    │
│  │  • Listings Management     │      │  • Search & Book           │    │
│  │  • Analytics Dashboard     │      │  • Profile Management      │    │
│  │  • Billing & Revenue       │      │  • My Bookings             │    │
│  └──────────────┬─────────────┘      └──────────────┬─────────────┘    │
│                 │                                    │                   │
└─────────────────┼────────────────────────────────────┼───────────────────┘
                  │                                    │
                  └────────────────┬───────────────────┘
                                   │
                                   │ HTTP REST API
                                   │
┌──────────────────────────────────▼────────────────────────────────────────┐
│                         BACKEND API LAYER                                  │
│                         (Node.js + Express)                                │
│                         Port 5001                                          │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │                        API GATEWAY                                   │ │
│  │  • Route Requests                                                    │ │
│  │  • Authentication & Authorization                                    │ │
│  │  • Request Validation                                                │ │
│  │  • Error Handling                                                    │ │
│  └────┬──────────────┬──────────────┬──────────────┬──────────────┬────┘ │
│       │              │              │              │              │       │
│       ▼              ▼              ▼              ▼              ▼       │
│  ┌────────┐    ┌────────┐    ┌────────┐    ┌────────┐    ┌────────┐   │
│  │ Flight │    │ Hotel  │    │  Car   │    │  User  │    │ Admin  │   │
│  │Service │    │Service │    │Service │    │Service │    │Service │   │
│  └────┬───┘    └────┬───┘    └────┬───┘    └────┬───┘    └────┬───┘   │
│       │             │             │             │             │          │
└───────┼─────────────┼─────────────┼─────────────┼─────────────┼──────────┘
        │             │             │             │             │
        └─────────────┴─────────────┴─────────────┴─────────────┘
                                    │
┌───────────────────────────────────▼───────────────────────────────────────┐
│                          DATA LAYER                                        │
│                                                                             │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐               │
│  │    MySQL     │    │    Redis     │    │    Kafka     │               │
│  │   Database   │    │    Cache     │    │    Queue     │               │
│  │   Port 3306  │    │   Port 6379  │    │   Port 9092  │               │
│  └──────────────┘    └──────────────┘    └──────────────┘               │
└───────────────────────────────────────────────────────────────────────────┘
```

---

## ✈️ FLIGHT SERVICE ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────┐
│                    FLIGHT SERVICE                            │
└─────────────────────────────────────────────────────────────┘

USER REQUEST
     │
     ▼
┌─────────────────────────────────────────────────────────────┐
│  API Endpoints:                                              │
│  • GET  /api/admin/listings/flights      (Get all flights)  │
│  • POST /api/admin/listings/flights      (Add new flight)   │
│  • GET  /api/traveler/flights/search     (Search flights)   │
│  • POST /api/traveler/bookings           (Book flight)      │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  Flight Controller (Business Logic)                         │
│                                                               │
│  searchFlights(departure, arrival, date):                   │
│    1. Check Redis cache                                     │
│    2. If miss, query database                               │
│    3. Filter by availability                                │
│    4. Sort by price/time                                    │
│    5. Cache results (5 min)                                 │
│    6. Return flight list                                    │
│                                                               │
│  bookFlight(flightId, userId, passengers):                  │
│    1. Validate flight exists                                │
│    2. Check seat availability                               │
│    3. Begin transaction                                     │
│    4. Create booking record                                 │
│    5. Decrement available seats                             │
│    6. Create billing record                                 │
│    7. Commit transaction                                    │
│    8. Publish to Kafka                                      │
│    9. Return confirmation                                   │
└────────────────────────┬────────────────────────────────────┘
                         │
         ┌───────────────┼───────────────┐
         │               │               │
         ▼               ▼               ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│    MySQL     │  │    Redis     │  │    Kafka     │
│              │  │              │  │              │
│ flights      │  │ Cache:       │  │ Topic:       │
│ ├─flight_id  │  │ flights:JFK  │  │ flight-      │
│ ├─airline    │  │ flights:LAX  │  │ bookings     │
│ ├─departure  │  │ search:*     │  │              │
│ ├─arrival    │  │ TTL: 300s    │  │ Consumers:   │
│ ├─price      │  │              │  │ • Email      │
│ ├─seats      │  │              │  │ • Analytics  │
│ └─available  │  │              │  │              │
└──────────────┘  └──────────────┘  └──────────────┘

FEATURES:
✅ Search by route (JFK → LAX)
✅ Filter by date, price, airline
✅ Real-time seat availability
✅ Transaction-safe booking
✅ Price caching (5 min)
✅ Event publishing for notifications
```

---

## 🏨 HOTEL SERVICE ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────┐
│                    HOTEL SERVICE                             │
└─────────────────────────────────────────────────────────────┘

USER REQUEST
     │
     ▼
┌─────────────────────────────────────────────────────────────┐
│  API Endpoints:                                              │
│  • GET  /api/admin/listings/hotels       (Get all hotels)   │
│  • POST /api/admin/listings/hotels       (Add new hotel)    │
│  • GET  /api/traveler/hotels/search      (Search hotels)    │
│  • POST /api/traveler/bookings           (Book hotel)       │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  Hotel Controller (Business Logic)                          │
│                                                               │
│  searchHotels(city, checkIn, checkOut, priceRange):         │
│    1. Check Redis cache by city                            │
│    2. If miss, query database                               │
│    3. Filter by:                                            │
│       • City/location                                       │
│       • Price range                                         │
│       • Star rating                                         │
│       • Amenities (pool, wifi, parking)                    │
│    4. Check room availability                               │
│    5. Calculate total price (nights × rate)                │
│    6. Cache results (5 min)                                 │
│    7. Return hotel list                                     │
│                                                               │
│  bookHotel(hotelId, userId, checkIn, checkOut, rooms):      │
│    1. Validate hotel exists                                 │
│    2. Check room availability for dates                     │
│    3. Calculate total cost                                  │
│    4. Begin transaction                                     │
│    5. Create booking record                                 │
│    6. Decrement available rooms                             │
│    7. Create billing record                                 │
│    8. Commit transaction                                    │
│    9. Publish to Kafka                                      │
│   10. Return confirmation                                   │
└────────────────────────┬────────────────────────────────────┘
                         │
         ┌───────────────┼───────────────┐
         │               │               │
         ▼               ▼               ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│    MySQL     │  │    Redis     │  │    Kafka     │
│              │  │              │  │              │
│ hotels       │  │ Cache:       │  │ Topic:       │
│ ├─hotel_id   │  │ hotels:NYC   │  │ hotel-       │
│ ├─name       │  │ hotels:LA    │  │ bookings     │
│ ├─city       │  │ search:*     │  │              │
│ ├─address    │  │ TTL: 300s    │  │ Consumers:   │
│ ├─rating     │  │              │  │ • Email      │
│ ├─price/night│  │              │  │ • Analytics  │
│ ├─rooms      │  │              │  │ • Inventory  │
│ ├─available  │  │              │  │              │
│ └─amenities  │  │              │  │              │
└──────────────┘  └──────────────┘  └──────────────┘

FEATURES:
✅ Search by city/location
✅ Filter by price, rating, amenities
✅ JSON amenities (pool, wifi, parking, gym)
✅ Multi-night booking calculation
✅ Room availability tracking
✅ Transaction-safe booking
✅ Amenity-based recommendations
```

---

## 🚗 CAR SERVICE ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────┐
│                     CAR SERVICE                              │
└─────────────────────────────────────────────────────────────┘

USER REQUEST
     │
     ▼
┌─────────────────────────────────────────────────────────────┐
│  API Endpoints:                                              │
│  • GET  /api/admin/listings/cars         (Get all cars)     │
│  • POST /api/admin/listings/cars         (Add new car)      │
│  • GET  /api/traveler/cars/search        (Search cars)      │
│  • POST /api/traveler/bookings           (Book car)         │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  Car Controller (Business Logic)                            │
│                                                               │
│  searchCars(city, pickupDate, returnDate, filters):         │
│    1. Check Redis cache by city                            │
│    2. If miss, query database                               │
│    3. Filter by:                                            │
│       • City/location                                       │
│       • Price range (min/max)                              │
│       • Car type (economy, SUV, luxury)                    │
│       • Seats (2, 4, 5, 7+)                                │
│       • Transmission (auto/manual)                         │
│    4. Check availability                                    │
│    5. Calculate rental cost (days × rate)                  │
│    6. Cache results (3 min)                                 │
│    7. Return car list                                       │
│                                                               │
│  bookCar(carId, userId, pickupDate, returnDate):            │
│    1. Validate car exists                                   │
│    2. Check availability for dates                          │
│    3. Calculate rental days & cost                          │
│    4. Begin transaction                                     │
│    5. Create booking record                                 │
│    6. Mark car as unavailable                               │
│    7. Create billing record                                 │
│    8. Commit transaction                                    │
│    9. Publish to Kafka                                      │
│   10. Return confirmation                                   │
└────────────────────────┬────────────────────────────────────┘
                         │
         ┌───────────────┼───────────────┐
         │               │               │
         ▼               ▼               ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│    MySQL     │  │    Redis     │  │    Kafka     │
│              │  │              │  │              │
│ cars         │  │ Cache:       │  │ Topic:       │
│ ├─car_id     │  │ cars:NYC     │  │ car-         │
│ ├─vendor_id  │  │ cars:LA      │  │ bookings     │
│ ├─type       │  │ search:*     │  │              │
│ ├─company    │  │ TTL: 180s    │  │ Consumers:   │
│ ├─model      │  │              │  │ • Email      │
│ ├─seats      │  │              │  │ • Analytics  │
│ ├─price/day  │  │              │  │ • Vendor     │
│ ├─city       │  │              │  │              │
│ └─available  │  │              │  │              │
└──────────────┘  └──────────────┘  └──────────────┘

FEATURES:
✅ Search by city (local rental model)
✅ Filter by price range, seats, type
✅ No route-based (from/to) - city-based
✅ Daily rate calculation
✅ Availability tracking
✅ Transaction-safe booking
✅ Vendor integration ready
```

---

## 👤 USER SERVICE ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────┐
│                     USER SERVICE                             │
└─────────────────────────────────────────────────────────────┘

USER REQUEST
     │
     ▼
┌─────────────────────────────────────────────────────────────┐
│  API Endpoints:                                              │
│  • POST /api/traveler/register          (Register user)     │
│  • POST /api/traveler/login             (Login user)        │
│  • GET  /api/traveler/profile           (Get profile)       │
│  • PUT  /api/traveler/profile           (Update profile)    │
│  • POST /api/traveler/profile/picture   (Upload picture)    │
│  • GET  /api/traveler/bookings          (Get my bookings)   │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  User Controller (Business Logic)                           │
│                                                               │
│  registerUser(email, password, firstName, lastName, ssn):   │
│    1. Validate email format                                 │
│    2. Check if email exists                                 │
│    3. Hash password (bcrypt, 10 rounds)                     │
│    4. Validate SSN format                                   │
│    5. Insert user record                                    │
│    6. Create session                                        │
│    7. Store session in Redis                                │
│    8. Return user data (no password)                        │
│                                                               │
│  loginUser(email, password):                                │
│    1. Find user by email                                    │
│    2. Compare password hash (bcrypt)                        │
│    3. If valid, create session                              │
│    4. Store session in Redis (1 hour)                       │
│    5. Return user data + token                              │
│                                                               │
│  updateProfile(userId, data):                               │
│    1. Validate user exists                                  │
│    2. Validate updated fields                               │
│    3. If profile picture, convert to base64                 │
│    4. Update user record                                    │
│    5. Invalidate cache                                      │
│    6. Return updated profile                                │
│                                                               │
│  getMyBookings(userId):                                     │
│    1. Check Redis cache                                     │
│    2. If miss, query database                               │
│    3. JOIN bookings with flights/hotels/cars                │
│    4. Include billing information                           │
│    5. Cache results (1 min)                                 │
│    6. Return booking list                                   │
└────────────────────────┬────────────────────────────────────┘
                         │
         ┌───────────────┼───────────────┐
         │               │               │
         ▼               ▼               ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│    MySQL     │  │    Redis     │  │    Kafka     │
│              │  │              │  │              │
│ users        │  │ Cache:       │  │ Topic:       │
│ ├─user_id    │  │ session:*    │  │ user-        │
│ ├─email      │  │ user:123     │  │ events       │
│ ├─password   │  │ bookings:*   │  │              │
│ ├─first_name │  │ TTL: 3600s   │  │ Events:      │
│ ├─last_name  │  │              │  │ • Register   │
│ ├─phone      │  │              │  │ • Login      │
│ ├─address    │  │              │  │ • Update     │
│ ├─ssn        │  │              │  │              │
│ └─profile_pic│  │              │  │              │
└──────────────┘  └──────────────┘  └──────────────┘

FEATURES:
✅ Secure registration (bcrypt hashing)
✅ Session management (Redis)
✅ Profile picture upload (base64)
✅ SSN storage and display
✅ My Bookings aggregation
✅ Data persistence across sessions
✅ No localStorage dependencies
```

---

## 👨‍💼 ADMIN SERVICE ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────┐
│                    ADMIN SERVICE                             │
└─────────────────────────────────────────────────────────────┘

ADMIN REQUEST
     │
     ▼
┌─────────────────────────────────────────────────────────────┐
│  API Endpoints:                                              │
│  • POST /api/admin/login                (Admin login)       │
│  • GET  /api/admin/analytics            (Dashboard data)    │
│  • GET  /api/admin/users                (All users)         │
│  • GET  /api/admin/bookings             (All bookings)      │
│  • GET  /api/admin/billing              (All billing)       │
│  • GET  /api/admin/listings/*           (All listings)      │
│  • POST /api/admin/listings/*           (Add listing)       │
│  • PUT  /api/admin/listings/*           (Update listing)    │
│  • DELETE /api/admin/listings/*         (Delete listing)    │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  Admin Controller (Business Logic)                          │
│                                                               │
│  getAnalytics():                                            │
│    1. Check Redis cache (1 min TTL)                        │
│    2. If miss, aggregate from database:                     │
│       • Total revenue (SUM billing.amount)                 │
│       • Total bookings (COUNT bookings)                    │
│       • Active users (COUNT users)                         │
│       • Recent bookings (LIMIT 10)                         │
│    3. Cache results                                         │
│    4. Return analytics object                               │
│                                                               │
│  getAllUsers():                                             │
│    1. Query users table                                     │
│    2. Exclude password field                                │
│    3. Include booking count per user                        │
│    4. Return user list                                      │
│                                                               │
│  getAllBookings():                                          │
│    1. Query bookings table                                  │
│    2. JOIN with users (get user info)                       │
│    3. JOIN with billing (get payment status)                │
│    4. Include listing details                               │
│    5. Order by date DESC                                    │
│    6. Return booking list                                   │
│                                                               │
│  addListing(type, data):                                    │
│    1. Validate listing type (flight/hotel/car)             │
│    2. Validate required fields                              │
│    3. Generate unique ID                                    │
│    4. Insert into appropriate table                         │
│    5. Invalidate cache                                      │
│    6. Publish to Kafka                                      │
│    7. Return created listing                                │
│                                                               │
│  getBillingReport():                                        │
│    1. Query billing table                                   │
│    2. JOIN with bookings                                    │
│    3. Calculate totals by status                            │
│    4. Group by date/month                                   │
│    5. Return billing report                                 │
└────────────────────────┬────────────────────────────────────┘
                         │
         ┌───────────────┼───────────────┐
         │               │               │
         ▼               ▼               ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│    MySQL     │  │    Redis     │  │    Kafka     │
│              │  │              │  │              │
│ All Tables:  │  │ Cache:       │  │ Topic:       │
│ • users      │  │ analytics    │  │ admin-       │
│ • flights    │  │ TTL: 60s     │  │ events       │
│ • hotels     │  │              │  │              │
│ • cars       │  │ users:all    │  │ Events:      │
│ • bookings   │  │ bookings:all │  │ • Add        │
│ • billing    │  │ billing:all  │  │ • Update     │
│ • vendors    │  │              │  │ • Delete     │
└──────────────┘  └──────────────┘  └──────────────┘

FEATURES:
✅ Real-time analytics dashboard
✅ User management (view all users)
✅ Booking management (view all bookings)
✅ Billing & revenue tracking
✅ Listings CRUD (Create, Read, Update, Delete)
✅ Auto-refresh every 5-10 seconds
✅ Aggregated reports
```

---

## 🔄 INTER-SERVICE COMMUNICATION

```
┌─────────────────────────────────────────────────────────────┐
│              HOW SERVICES WORK TOGETHER                      │
└─────────────────────────────────────────────────────────────┘

EXAMPLE: User Books a Flight

1. USER SERVICE
   │ Authenticate user
   │ Validate session
   ▼
2. FLIGHT SERVICE
   │ Check flight availability
   │ Validate booking data
   ▼
3. DATABASE TRANSACTION
   │ BEGIN TRANSACTION
   │ ├─ Create booking (bookings table)
   │ ├─ Update flight seats (flights table)
   │ ├─ Create billing (billing table)
   │ COMMIT
   ▼
4. CACHE UPDATE
   │ Invalidate flight cache
   │ Update user session
   ▼
5. EVENT PUBLISHING
   │ Kafka: flight-booking event
   │ ├─ Email Service → Send confirmation
   │ ├─ Analytics Service → Track metrics
   │ └─ Admin Service → Update dashboard
   ▼
6. RESPONSE
   │ Return booking confirmation
   │ Frontend updates UI


SHARED RESOURCES:

┌──────────────┐
│    MySQL     │ ← All services read/write
└──────────────┘

┌──────────────┐
│    Redis     │ ← All services cache data
└──────────────┘

┌──────────────┐
│    Kafka     │ ← All services publish events
└──────────────┘
```

---

## 📊 SERVICE COMPARISON TABLE

| Service | Primary Function | Database Tables | Cache Keys | Kafka Topics |
|---------|-----------------|-----------------|------------|--------------|
| **Flight** | Search & book flights | flights, bookings, billing | flights:*, search:* | flight-bookings |
| **Hotel** | Search & book hotels | hotels, bookings, billing | hotels:*, search:* | hotel-bookings |
| **Car** | Search & book cars | cars, vendors, bookings, billing | cars:*, search:* | car-bookings |
| **User** | Auth & profile | users, bookings | session:*, user:* | user-events |
| **Admin** | Management & analytics | All tables | analytics, users:all | admin-events |

---

## 🎯 SERVICE RESPONSIBILITIES

### ✈️ Flight Service
- Search flights by route, date, price
- Check seat availability
- Book flights with transaction safety
- Update seat inventory
- Publish booking events

### 🏨 Hotel Service
- Search hotels by city, amenities
- Check room availability
- Book hotels for date ranges
- Calculate multi-night pricing
- Manage amenities (JSON)

### 🚗 Car Service
- Search cars by city, type, seats
- Check car availability
- Book cars for rental periods
- Calculate daily rental costs
- Vendor management

### 👤 User Service
- User registration & authentication
- Password hashing (bcrypt)
- Session management (Redis)
- Profile management (including SSN, picture)
- My Bookings aggregation

### 👨‍💼 Admin Service
- Analytics dashboard (revenue, bookings, users)
- User management (view all)
- Booking management (view all)
- Billing reports
- Listings CRUD operations
- Real-time data refresh

---

## 🔐 SECURITY BY SERVICE

```
┌─────────────────────────────────────────────────────────────┐
│                    SECURITY LAYERS                           │
└─────────────────────────────────────────────────────────────┘

USER SERVICE:
✅ bcrypt password hashing (10 rounds)
✅ Session tokens in Redis
✅ SSN encryption (stored securely)
✅ Email validation
✅ Password strength requirements

FLIGHT/HOTEL/CAR SERVICES:
✅ Authentication required for booking
✅ Transaction safety (ACID)
✅ Inventory validation
✅ SQL injection prevention (parameterized queries)
✅ Input sanitization

ADMIN SERVICE:
✅ Admin-only authentication
✅ Role-based access control
✅ Audit logging (Kafka events)
✅ Secure endpoints
✅ Data aggregation (no sensitive data exposure)

ALL SERVICES:
✅ CORS protection
✅ Rate limiting (future)
✅ Error handling (no data leaks)
✅ HTTPS ready
```

---

## 🎯 PRESENTATION TALKING POINTS

**"How are services organized?"**
> "We have 5 main services: Flight, Hotel, Car, User, and Admin. Each service handles its own domain logic, shares the same database and cache, and communicates via Kafka events."

**"How does booking work?"**
> "When a user books a flight, the User Service authenticates them, the Flight Service validates availability, a database transaction ensures consistency, Redis cache is updated, and Kafka publishes events for email and analytics."

**"What about data consistency?"**
> "All services use MySQL transactions with ACID compliance. If any step fails during booking - the entire transaction rolls back, ensuring data integrity."

**"How do services communicate?"**
> "Services share MySQL for data, Redis for caching, and Kafka for async events. For example, when a booking is created, Kafka notifies the email service and analytics service automatically."

**"What makes each service unique?"**
> "Flight Service handles routes and seats, Hotel Service manages amenities and multi-night stays, Car Service uses city-based rentals with daily rates, User Service handles authentication and profiles, Admin Service provides analytics and management."

---

**🏢 USE THIS FOR YOUR PRESENTATION! 🏢**

Shows clear separation of concerns and how each service works independently while sharing resources.
