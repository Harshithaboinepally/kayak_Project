# 📨 WHAT GOES TO KAFKA IN OUR WORKFLOW

**Complete Breakdown of Kafka Events in Kayak Platform**

---

## 🎯 KAFKA TOPICS & EVENTS

Based on our system architecture, here's everything that gets published to Kafka:

---

## 📋 KAFKA TOPICS OVERVIEW

```
┌─────────────────────────────────────────────────────────┐
│                    KAFKA TOPICS                          │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  1. flight-bookings    → Flight booking events          │
│  2. hotel-bookings     → Hotel booking events           │
│  3. car-bookings       → Car rental booking events      │
│  4. user-events        → User registration/login events │
│  5. admin-events       → Admin actions/changes          │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

---

## 1️⃣ FLIGHT BOOKINGS (Topic: `flight-bookings`)

### **When Published:**
After successful flight booking is committed to MySQL

### **Event Trigger:**
```javascript
// After MySQL COMMIT succeeds
POST /api/traveler/bookings
→ MySQL: INSERT INTO bookings, UPDATE flights, INSERT INTO billing
→ COMMIT ✓
→ Publish to Kafka ← HERE
```

### **Event Payload:**
```javascript
{
  event_type: "FlightBooked",
  event_id: "evt_123456",
  timestamp: "2024-12-01T10:30:00Z",
  
  booking: {
    booking_id: "BK789",
    user_id: 123,
    flight_id: "ua-1234",
    airline_name: "United Airlines",
    departure_airport: "JFK",
    arrival_airport: "LAX",
    departure_datetime: "2024-12-15 08:00:00",
    arrival_datetime: "2024-12-15 11:30:00",
    passengers: 2,
    total_price: 599.98,
    status: "confirmed"
  },
  
  user: {
    user_id: 123,
    email: "john@example.com",
    first_name: "John",
    last_name: "Doe",
    phone: "555-1234"
  },
  
  payment: {
    billing_id: "BILL456",
    amount: 599.98,
    payment_method: "Credit Card",
    payment_status: "completed"
  }
}
```

### **Kafka Consumers (Who Listens):**

**1. Email Service**
```javascript
// Consumes: flight-bookings
// Action: Send booking confirmation email

Subject: "Flight Booking Confirmed - BK789"
Body: 
  "Dear John,
   Your flight from JFK to LAX on Dec 15, 2024 is confirmed.
   Booking ID: BK789
   Confirmation Code: CONF456
   Total: $599.98"
```

**2. Analytics Service**
```javascript
// Consumes: flight-bookings
// Action: Track booking metrics

- Increment total_bookings counter
- Add $599.98 to total_revenue
- Track popular route (JFK → LAX)
- Update user booking history
- Generate daily/weekly reports
```

**3. Notification Service**
```javascript
// Consumes: flight-bookings
// Action: Send push notification (if mobile app exists)

"Your flight booking is confirmed! ✈️"
```

**4. Inventory Service (Future)**
```javascript
// Consumes: flight-bookings
// Action: Update inventory across systems

- Sync with airline API
- Update seat maps
- Trigger partner notifications
```

---

## 2️⃣ HOTEL BOOKINGS (Topic: `hotel-bookings`)

### **When Published:**
After successful hotel booking is committed to MySQL

### **Event Trigger:**
```javascript
POST /api/traveler/bookings (type: hotel)
→ MySQL: INSERT INTO bookings, UPDATE hotels, INSERT INTO billing
→ COMMIT ✓
→ Publish to Kafka ← HERE
```

### **Event Payload:**
```javascript
{
  event_type: "HotelBooked",
  event_id: "evt_234567",
  timestamp: "2024-12-01T11:00:00Z",
  
  booking: {
    booking_id: "BK790",
    user_id: 123,
    hotel_id: 5,
    hotel_name: "Grand Plaza Hotel",
    city: "New York",
    check_in_date: "2024-12-20",
    check_out_date: "2024-12-25",
    nights: 5,
    rooms: 1,
    price_per_night: 250.00,
    total_price: 1250.00,
    status: "confirmed"
  },
  
  user: {
    user_id: 123,
    email: "john@example.com",
    first_name: "John",
    last_name: "Doe"
  },
  
  payment: {
    billing_id: "BILL457",
    amount: 1250.00,
    payment_status: "completed"
  }
}
```

### **Kafka Consumers:**

**1. Email Service**
```
Subject: "Hotel Reservation Confirmed - BK790"
Body: "Your stay at Grand Plaza Hotel from Dec 20-25 is confirmed."
```

**2. Analytics Service**
```
- Track hotel bookings
- Popular destinations
- Revenue by city
```

**3. Hotel Partner API (Future)**
```
- Notify hotel of reservation
- Update room availability
- Send guest information
```

---

## 3️⃣ CAR BOOKINGS (Topic: `car-bookings`)

### **When Published:**
After successful car rental booking is committed to MySQL

### **Event Trigger:**
```javascript
POST /api/traveler/bookings (type: car)
→ MySQL: INSERT INTO bookings, UPDATE cars, INSERT INTO billing
→ COMMIT ✓
→ Publish to Kafka ← HERE
```

### **Event Payload:**
```javascript
{
  event_type: "CarBooked",
  event_id: "evt_345678",
  timestamp: "2024-12-01T12:00:00Z",
  
  booking: {
    booking_id: "BK791",
    user_id: 123,
    car_id: 8,
    vendor_name: "Enterprise",
    car_type: "SUV",
    model: "Toyota RAV4",
    pickup_date: "2024-12-15",
    return_date: "2024-12-20",
    days: 5,
    daily_rate: 75.00,
    total_price: 375.00,
    pickup_location: "Los Angeles Airport",
    status: "confirmed"
  },
  
  user: {
    user_id: 123,
    email: "john@example.com",
    first_name: "John",
    last_name: "Doe"
  },
  
  payment: {
    billing_id: "BILL458",
    amount: 375.00,
    payment_status: "completed"
  }
}
```

### **Kafka Consumers:**

**1. Email Service**
```
Subject: "Car Rental Confirmed - BK791"
Body: "Your Toyota RAV4 rental from Dec 15-20 is confirmed."
```

**2. Analytics Service**
```
- Track car rental bookings
- Popular car types
- Revenue by vendor
```

**3. Vendor API (Future)**
```
- Notify Enterprise of reservation
- Update car availability
- Send driver information
```

---

## 4️⃣ USER EVENTS (Topic: `user-events`)

### **Events Published:**

### **A. User Registration**

**When:** After successful user registration in MySQL

```javascript
{
  event_type: "UserRegistered",
  event_id: "evt_456789",
  timestamp: "2024-12-01T09:00:00Z",
  
  user: {
    user_id: 124,
    email: "jane@example.com",
    first_name: "Jane",
    last_name: "Smith",
    registration_date: "2024-12-01",
    account_type: "traveler"
  }
}
```

**Consumers:**
- **Email Service**: Send welcome email
- **Analytics Service**: Track new user signups
- **Marketing Service**: Add to mailing list

### **B. User Login**

**When:** After successful authentication

```javascript
{
  event_type: "UserLoggedIn",
  event_id: "evt_567890",
  timestamp: "2024-12-01T10:00:00Z",
  
  user: {
    user_id: 123,
    email: "john@example.com",
    login_time: "2024-12-01T10:00:00Z",
    ip_address: "192.168.1.1",
    device: "Chrome/MacOS"
  }
}
```

**Consumers:**
- **Analytics Service**: Track active users
- **Security Service**: Monitor login patterns
- **Fraud Detection**: Check for suspicious activity

### **C. Profile Update**

**When:** After user updates profile information

```javascript
{
  event_type: "ProfileUpdated",
  event_id: "evt_678901",
  timestamp: "2024-12-01T11:00:00Z",
  
  user: {
    user_id: 123,
    email: "john@example.com",
    updated_fields: ["phone", "address"],
    old_values: { phone: "555-1234", address: "123 Old St" },
    new_values: { phone: "555-5678", address: "456 New Ave" }
  }
}
```

**Consumers:**
- **Audit Service**: Log profile changes
- **Analytics Service**: Track user engagement

---

## 5️⃣ ADMIN EVENTS (Topic: `admin-events`)

### **Events Published:**

### **A. Listing Added**

**When:** Admin adds new flight/hotel/car

```javascript
{
  event_type: "ListingAdded",
  event_id: "evt_789012",
  timestamp: "2024-12-01T14:00:00Z",
  
  admin: {
    admin_id: 1,
    email: "admin@kayak.com"
  },
  
  listing: {
    listing_type: "flight",
    listing_id: "ua-5678",
    airline_name: "United Airlines",
    route: "SFO → NYC",
    price: 399.99
  }
}
```

**Consumers:**
- **Cache Service**: Invalidate flight cache
- **Search Index**: Update search index
- **Analytics Service**: Track inventory changes

### **B. Listing Updated**

**When:** Admin modifies existing listing

```javascript
{
  event_type: "ListingUpdated",
  event_id: "evt_890123",
  timestamp: "2024-12-01T15:00:00Z",
  
  admin: {
    admin_id: 1,
    email: "admin@kayak.com"
  },
  
  listing: {
    listing_type: "hotel",
    listing_id: 5,
    hotel_name: "Grand Plaza Hotel",
    updated_fields: ["price_per_night"],
    old_value: 250.00,
    new_value: 275.00
  }
}
```

**Consumers:**
- **Cache Service**: Invalidate hotel cache
- **Notification Service**: Alert users with saved searches
- **Analytics Service**: Track price changes

### **C. Listing Deleted**

**When:** Admin removes listing

```javascript
{
  event_type: "ListingDeleted",
  event_id: "evt_901234",
  timestamp: "2024-12-01T16:00:00Z",
  
  admin: {
    admin_id: 1,
    email: "admin@kayak.com"
  },
  
  listing: {
    listing_type: "car",
    listing_id: 12,
    reason: "Vehicle retired"
  }
}
```

**Consumers:**
- **Cache Service**: Remove from cache
- **Search Index**: Remove from search
- **Audit Service**: Log deletion

---

## 📊 KAFKA WORKFLOW SUMMARY

### **Complete Event Flow:**

```
┌─────────────────────────────────────────────────────────────┐
│                    USER BOOKS FLIGHT                         │
└─────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│  1. Backend validates request                                │
│  2. MySQL transaction (INSERT bookings, UPDATE flights)      │
│  3. COMMIT to database ✓                                     │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  4. Publish to Kafka: "flight-bookings" topic                │
│     Message: { booking_id, user_id, flight_id, ... }         │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ├─────────────┬──────────────┬────────┐
                         │             │              │        │
                         ▼             ▼              ▼        ▼
              ┌──────────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐
              │Email Service │ │Analytics │ │Notification│ │Audit Log │
              │              │ │Service   │ │Service   │ │Service   │
              │Send confirm  │ │Track     │ │Push      │ │Log event │
              │email ✉️      │ │metrics 📊│ │notif 📱  │ │to DB 📝  │
              └──────────────┘ └──────────┘ └──────────┘ └──────────┘
```

---

## 🎯 WHAT GOES TO KAFKA (CHECKLIST)

### ✅ **Events We Publish:**

**Booking Events:**
- ✅ Flight booking created
- ✅ Hotel booking created
- ✅ Car booking created
- ✅ Booking cancelled (future)
- ✅ Booking modified (future)

**User Events:**
- ✅ User registered
- ✅ User logged in
- ✅ Profile updated
- ✅ Password changed (future)

**Admin Events:**
- ✅ Listing added (flight/hotel/car)
- ✅ Listing updated
- ✅ Listing deleted
- ✅ User account modified (future)

**System Events (Future):**
- ⏳ Payment processed
- ⏳ Refund issued
- ⏳ Review submitted
- ⏳ Search performed (analytics)

---

## 🚫 WHAT DOESN'T GO TO KAFKA

### **Things We DON'T Publish:**

**1. Search Queries**
- **Why:** Too high volume, not actionable
- **Alternative:** Log to analytics database directly

**2. Page Views**
- **Why:** Frontend analytics, not backend events
- **Alternative:** Google Analytics or similar

**3. Cache Hits/Misses**
- **Why:** Internal performance metrics
- **Alternative:** Redis INFO stats

**4. Database Queries**
- **Why:** Too low-level, not business events
- **Alternative:** MySQL slow query log

**5. Authentication Tokens**
- **Why:** Security risk
- **Alternative:** Store in Redis only

**6. Sensitive Data (SSN, Credit Cards)**
- **Why:** Security and compliance
- **Alternative:** Never publish to Kafka

---

## 🔄 KAFKA CONSUMER SERVICES

### **Who Consumes Kafka Events:**

```
┌─────────────────────────────────────────────────────────┐
│              KAFKA CONSUMER SERVICES                     │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  1. Email Service (Node.js/Python)                      │
│     - Sends booking confirmations                       │
│     - Sends welcome emails                              │
│     - Sends password reset emails                       │
│                                                          │
│  2. Analytics Service (Python/Spark)                    │
│     - Tracks booking metrics                            │
│     - Generates reports                                 │
│     - Updates dashboards                                │
│                                                          │
│  3. Notification Service (Node.js)                      │
│     - Sends push notifications                          │
│     - Sends SMS alerts                                  │
│     - Real-time updates                                 │
│                                                          │
│  4. Audit Service (Python)                              │
│     - Logs all events                                   │
│     - Compliance tracking                               │
│     - Security monitoring                               │
│                                                          │
│  5. Cache Invalidation Service (Node.js)                │
│     - Invalidates Redis cache                           │
│     - Updates search indexes                            │
│     - Syncs data across services                        │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

---

## 📈 KAFKA METRICS

### **Event Volume (Estimated):**

```
Daily Events:
├─ flight-bookings: 100 events/day
├─ hotel-bookings: 50 events/day
├─ car-bookings: 30 events/day
├─ user-events: 200 events/day (registrations + logins)
└─ admin-events: 20 events/day

Total: ~400 events/day
Peak: ~50 events/hour (lunch time)
```

### **Message Size:**

```
Average message size: 2KB
Daily data: 400 events × 2KB = 800KB/day
Monthly data: 800KB × 30 = 24MB/month

Kafka retention: 7 days
Storage needed: 800KB × 7 = 5.6MB
```

---

## 🎤 PRESENTATION TALKING POINTS

### **What to Say:**

> "We use Kafka as our event bus for asynchronous processing. After a booking is successfully committed to MySQL, we publish an event to Kafka. This event is consumed by multiple services:
> 
> **1. Email Service** sends confirmation emails
> **2. Analytics Service** tracks metrics and updates dashboards
> **3. Notification Service** sends push notifications
> **4. Audit Service** logs events for compliance
> 
> We publish 5 types of events: flight bookings, hotel bookings, car bookings, user events, and admin events. This decouples our services - the booking API doesn't need to know about email sending or analytics. Each consumer processes events independently and asynchronously.
> 
> We handle about 400 events per day, with peak load of 50 events per hour. Kafka provides reliability - if a consumer is down, messages are queued and processed when it comes back up. This is the same pattern used by Uber, Airbnb, and Netflix."

---

## 🔍 EXAMPLE: COMPLETE BOOKING FLOW

### **Step-by-Step:**

```
1. User clicks "Book Flight" button
   ↓
2. Frontend sends POST /api/traveler/bookings
   ↓
3. Backend validates request
   ↓
4. MySQL Transaction:
   - INSERT INTO bookings
   - UPDATE flights (reduce seats)
   - INSERT INTO billing
   ↓
5. COMMIT ✓ (Booking saved)
   ↓
6. Publish to Kafka: "flight-bookings"
   Message: {
     booking_id: "BK789",
     user_id: 123,
     flight_id: "ua-1234",
     email: "john@example.com",
     total_price: 599.98
   }
   ↓
7. Kafka distributes to consumers:
   
   Consumer 1 (Email Service):
   - Receives message
   - Generates confirmation email
   - Sends via SendGrid/SMTP
   - Email delivered: "Your booking is confirmed!"
   
   Consumer 2 (Analytics Service):
   - Receives message
   - Updates total_bookings counter
   - Adds $599.98 to revenue
   - Updates popular routes
   - Refreshes admin dashboard
   
   Consumer 3 (Notification Service):
   - Receives message
   - Sends push notification
   - "Flight booked! ✈️"
   
   Consumer 4 (Audit Service):
   - Receives message
   - Logs to audit_log table
   - Timestamp, user, action, details
   ↓
8. Backend returns success to frontend
   ↓
9. Frontend shows confirmation page
   ↓
10. User receives email (async, 2-5 seconds later)
```

---

**📨 THIS IS EVERYTHING THAT GOES TO KAFKA! 📨**

Use this to explain your event-driven architecture and Kafka usage.
