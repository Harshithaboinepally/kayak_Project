# Kayak Travel Platform - Setup Guide

## Prerequisites
- Node.js v18+ and npm
- MySQL 8.0+
- MongoDB 4.4+
- Kafka (optional, for event streaming)
- Redis (optional, for caching)

## Quick Start

### 1. Clone the Repository
```bash
git clone https://github.com/aj1575/Kayak_prototype.git
cd Kayak_prototype
```

### 2. Install Dependencies
```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend && npm install && cd ..

# Install admin frontend dependencies
cd frontend && npm install && cd ..

# Install traveler frontend dependencies
cd traveler-frontend && npm install && cd ..

# Install booking consumer dependencies (optional)
cd booking-consumer && npm install && cd ..
```

### 3. Database Setup

#### MySQL Setup
```bash
# Login to MySQL
mysql -u root -p

# Run the initialization script
source backend/scripts/init-db.sql

# Load sample data (optional)
source backend/scripts/sample-data.sql
```

**Database Credentials:**
- Host: `127.0.0.1`
- Port: `3306`
- User: `kayak_user`
- Password: `kayak_pass_2024`
- Database: `kayak_db`

#### MongoDB Setup
MongoDB will auto-create collections on first use. Ensure MongoDB is running:
```bash
# Check MongoDB status
brew services list | grep mongodb

# Start MongoDB if needed
brew services start mongodb-community
```

**MongoDB URI:** `mongodb://localhost:27017/kayak_admin`

### 4. Environment Configuration

#### Backend (.env)
Create `backend/.env` (or copy from `.env.example`):
```env
PORT=5001
NODE_ENV=development

# MySQL
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=kayak_user
MYSQL_PASSWORD=kayak_pass_2024
MYSQL_DATABASE=kayak_db

# MongoDB
MONGODB_URI=mongodb://localhost:27017/kayak_admin

# JWT
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=24h

# Admin
ADMIN_DEFAULT_PASSWORD=Admin@123

# CORS
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001
```

#### Booking Consumer (.env) - Optional
Create `booking-consumer/.env`:
```env
KAFKA_BROKERS=localhost:9092
DB_HOST=127.0.0.1
DB_USER=kayak_user
DB_PASSWORD=kayak_pass_2024
DB_NAME=kayak_db
```

### 5. Start Services

#### Option A: Start All Services (Recommended)
```bash
npm start
```
This starts:
- Backend API on port 5001
- Admin Frontend on port 3000
- Traveler Frontend on port 3001

#### Option B: Start Services Individually
```bash
# Terminal 1 - Backend
npm run start:backend

# Terminal 2 - Admin Frontend
npm run start:frontend

# Terminal 3 - Traveler Frontend
npm run start:traveler
```

### 6. Access the Application

- **Admin Panel:** http://localhost:3000
  - Email: `admin@kayak.com`
  - Password: `Admin@123`

- **Traveler Site:** http://localhost:3001

- **Backend API:** http://localhost:5001

## Project Structure

```
jottx-kayak/
├── backend/                 # Node.js/Express backend API
│   ├── src/
│   │   ├── controllers/    # Request handlers
│   │   ├── models/         # MySQL & MongoDB models
│   │   ├── routes/         # API routes
│   │   ├── config/         # Database & service configs
│   │   └── middleware/     # Auth & validation
│   └── scripts/            # Database setup scripts
├── frontend/               # Admin React frontend
│   └── src/
│       ├── pages/          # Admin pages
│       └── services/       # API clients
├── traveler-frontend/      # Traveler React frontend
│   └── src/
│       ├── pages/          # Traveler pages
│       └── services/       # API clients
└── booking-consumer/       # Kafka consumer (optional)
```

## Key Features

### Admin Panel
- Manage flights, hotels, and cars
- Inline editing for all listing types
- Image upload and management
- Real-time thumbnails
- User management

### Traveler Site
- Search flights, hotels, and cars
- Filter by price, location, dates
- View detailed listings with images
- Compare prices across providers

## API Endpoints

### Public Endpoints
- `GET /api/admin/listings/flights` - Get all flights
- `GET /api/admin/listings/hotels` - Get all hotels
- `GET /api/admin/listings/cars` - Get all cars
- `GET /api/admin/listings/hotel/:id/images` - Get hotel images
- `GET /api/admin/listings/car/:id/images` - Get car images

### Protected Endpoints (Admin Only)
- `POST /api/admin/auth/login` - Admin login
- `POST /api/admin/listings/flight` - Add flight
- `PUT /api/admin/listings/flight/:id` - Update flight
- `POST /api/admin/listings/hotel` - Add hotel
- `PUT /api/admin/listings/hotel/:id` - Update hotel
- `POST /api/admin/listings/car` - Add car
- `PUT /api/admin/listings/car/:id` - Update car
- `POST /api/admin/listings/hotel/:id/images` - Add hotel image
- `POST /api/admin/listings/car/:id/images` - Add car image

## Troubleshooting

### Backend won't start
- Check MySQL is running: `mysql -u kayak_user -p`
- Check MongoDB is running: `brew services list | grep mongodb`
- Verify `.env` file exists in `backend/`

### Login fails
- Ensure backend is running on port 5001
- Clear browser localStorage and retry
- Verify admin user exists in database

### Images not showing
- Check MongoDB connection
- Verify image URLs are accessible
- Check browser console for errors

### Port conflicts
- Backend (5001): Change `PORT` in `backend/.env`
- Admin (3000): Change in `frontend/package.json` scripts
- Traveler (3001): Change in `traveler-frontend/package.json` scripts

## Development Notes

- Backend uses MySQL for core data and MongoDB for images
- JWT tokens expire after 24 hours
- Kafka and Redis are optional (non-blocking)
- All passwords are bcrypt-hashed
- CORS is configured for localhost:3000 and localhost:3001

## Support

For issues or questions, contact the development team.
