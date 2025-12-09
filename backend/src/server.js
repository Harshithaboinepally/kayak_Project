const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const { connectMongoDB, testMySQLConnection } = require('./config/database');
const { connectRedis } = require('./config/redis');
const { connectKafka } = require('./config/kafka');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const { getCacheMetrics, resetCacheMetrics } = require('./middleware/cacheMiddleware');

// Import routes
const authRoutes = require('./routes/authRoutes');
const listingsRoutes = require('./routes/listingsRoutes');
const usersRoutes = require('./routes/usersRoutes');
const billingRoutes = require('./routes/billingRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const travelerRoutes = require('./routes/travelerRoutes');
const kafkaBookingRoutes = require('../routes/kafka-bookings');

const app = express();
const PORT = process.env.PORT || 5001;

// Global configuration for performance testing
global.performanceConfig = {
  cacheEnabled: true,    // Toggle Redis caching
  kafkaEnabled: true,    // Toggle Kafka messaging
  compressionEnabled: true,
  connectionPooling: true
};

// Middleware
app.use(helmet());
app.use(compression());
const allowedOrigins = [
      "http://localhost:3000",
      "http://localhost:3001",
      "http://localhost:3002",
      "http://127.0.0.1:3002"
    ];
app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.log("❌ CORS blocked:", origin);
      callback(new Error("Not allowed by CORS"));
    }
  },
  methods: "GET,POST,PUT,DELETE,OPTIONS",
  credentials: true,
  allowedHeaders: ["Content-Type", "Authorization"]
}));

// Required for preflight requests
app.options("*", cors());
// Increase payload limits for image uploads (50MB)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Admin service is running',
    timestamp: new Date().toISOString(),
    version: '2.0.0'
  });
});

// Performance config endpoint - GET current config
app.get('/api/perf-config', (req, res) => {
  res.json({
    success: true,
    config: global.performanceConfig,
    timestamp: new Date().toISOString()
  });
});

// Performance config endpoint - POST to update config
app.post('/api/perf-config', (req, res) => {
  const { cacheEnabled, kafkaEnabled, compressionEnabled, connectionPooling } = req.body;
  
  if (typeof cacheEnabled === 'boolean') global.performanceConfig.cacheEnabled = cacheEnabled;
  if (typeof kafkaEnabled === 'boolean') global.performanceConfig.kafkaEnabled = kafkaEnabled;
  if (typeof compressionEnabled === 'boolean') global.performanceConfig.compressionEnabled = compressionEnabled;
  if (typeof connectionPooling === 'boolean') global.performanceConfig.connectionPooling = connectionPooling;
  
  console.log('Performance config updated:', global.performanceConfig);
  
  res.json({
    success: true,
    message: 'Configuration updated',
    config: global.performanceConfig
  });
});

// Database stats endpoint
app.get('/api/db-stats', async (req, res) => {
  try {
    const { mysqlPool } = require('./config/database');
    const [flights] = await mysqlPool.execute('SELECT COUNT(*) as count FROM flights');
    const [hotels] = await mysqlPool.execute('SELECT COUNT(*) as count FROM hotels');
    const [cars] = await mysqlPool.execute('SELECT COUNT(*) as count FROM cars');
    const [users] = await mysqlPool.execute('SELECT COUNT(*) as count FROM users');
    const [bookings] = await mysqlPool.execute('SELECT COUNT(*) as count FROM bookings');
    
    res.json({
      success: true,
      stats: {
        flights: flights[0].count,
        hotels: hotels[0].count,
        cars: cars[0].count,
        users: users[0].count,
        bookings: bookings[0].count,
        total: flights[0].count + hotels[0].count + cars[0].count + users[0].count + bookings[0].count
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Performance Test Routes (for JMeter testing)
const mysql = require('mysql2/promise');
const { redisClient } = require('./config/redis');

const getDbConnection = async () => {
  return await mysql.createConnection({
    host: process.env.MYSQL_HOST || 'localhost',
    port: process.env.MYSQL_PORT || 3306,
    user: process.env.MYSQL_USER || 'kayak_user',
    password: process.env.MYSQL_PASSWORD || 'kayak_pass_2024',
    database: process.env.MYSQL_DATABASE || 'kayak_db'
  });
};

// Get all flights (with optional Redis caching)
app.get('/api/flights', async (req, res) => {
  try {
    const cacheKey = 'flights:all';
    const redis = redisClient();
    const useCache = global.performanceConfig.cacheEnabled && redis;
    
    // Try cache first (only if caching is enabled)
    if (useCache) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json({ success: true, data: JSON.parse(cached), cached: true });
      }
    }
    
    const conn = await getDbConnection();
    const [rows] = await conn.execute('SELECT * FROM flights LIMIT 100');
    await conn.end();
    
    // Cache result (only if caching is enabled)
    if (useCache) {
      await redis.setEx(cacheKey, 300, JSON.stringify(rows));
    }
    
    res.json({ success: true, data: rows, cached: false });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get all hotels (with optional Redis caching)
app.get('/api/hotels', async (req, res) => {
  try {
    const cacheKey = 'hotels:all';
    const redis = redisClient();
    const useCache = global.performanceConfig.cacheEnabled && redis;
    
    if (useCache) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json({ success: true, data: JSON.parse(cached), cached: true });
      }
    }
    
    const conn = await getDbConnection();
    const [rows] = await conn.execute('SELECT * FROM hotels LIMIT 100');
    await conn.end();
    
    if (useCache) {
      await redis.setEx(cacheKey, 300, JSON.stringify(rows));
    }
    
    res.json({ success: true, data: rows, cached: false });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get all cars (with optional Redis caching)
app.get('/api/cars', async (req, res) => {
  try {
    const cacheKey = 'cars:all';
    const redis = redisClient();
    const useCache = global.performanceConfig.cacheEnabled && redis;
    
    if (useCache) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json({ success: true, data: JSON.parse(cached), cached: true });
      }
    }
    
    const conn = await getDbConnection();
    const [rows] = await conn.execute('SELECT * FROM cars LIMIT 100');
    await conn.end();
    
    if (useCache) {
      await redis.setEx(cacheKey, 300, JSON.stringify(rows));
    }
    
    res.json({ success: true, data: rows, cached: false });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Search flights
app.get('/api/flights/search', async (req, res) => {
  try {
    const { origin, destination } = req.query;
    const cacheKey = `flights:search:${origin}:${destination}`;
    const redis = redisClient();
    const useCache = global.performanceConfig.cacheEnabled && redis;
    
    if (useCache) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json({ success: true, data: JSON.parse(cached), cached: true });
      }
    }
    
    const conn = await getDbConnection();
    const [rows] = await conn.execute(
      'SELECT * FROM flights WHERE origin LIKE ? OR destination LIKE ? LIMIT 50',
      [`%${origin || ''}%`, `%${destination || ''}%`]
    );
    await conn.end();
    
    if (useCache) {
      await redis.setEx(cacheKey, 300, JSON.stringify(rows));
    }
    
    res.json({ success: true, data: rows, cached: false });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Search hotels
app.get('/api/hotels/search', async (req, res) => {
  try {
    const { city } = req.query;
    const cacheKey = `hotels:search:${city}`;
    const redis = redisClient();
    
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json({ success: true, data: JSON.parse(cached), cached: true });
      }
    }
    
    const conn = await getDbConnection();
    const [rows] = await conn.execute(
      'SELECT * FROM hotels WHERE city LIKE ? LIMIT 50',
      [`%${city || ''}%`]
    );
    await conn.end();
    
    if (redis) {
      await redis.setEx(cacheKey, 300, JSON.stringify(rows));
    }
    
    res.json({ success: true, data: rows, cached: false });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get hotel by ID
app.get('/api/hotels/:id', async (req, res) => {
  try {
    const cacheKey = `hotel:${req.params.id}`;
    const redis = redisClient();
    
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json({ success: true, data: JSON.parse(cached), cached: true });
      }
    }
    
    const conn = await getDbConnection();
    const [rows] = await conn.execute('SELECT * FROM hotels WHERE id = ?', [req.params.id]);
    await conn.end();
    
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Hotel not found' });
    }
    
    if (redis) {
      await redis.setEx(cacheKey, 600, JSON.stringify(rows[0]));
    }
    
    res.json({ success: true, data: rows[0], cached: false });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get flight by ID (cacheable)
app.get('/api/flights/:id', async (req, res) => {
  try {
    const cacheKey = `flight:${req.params.id}`;
    const redis = redisClient();
    
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json({ success: true, data: JSON.parse(cached), cached: true });
      }
    }
    
    const conn = await getDbConnection();
    const [rows] = await conn.execute('SELECT * FROM flights WHERE id = ?', [req.params.id]);
    await conn.end();
    
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Flight not found' });
    }
    
    if (redis) {
      await redis.setEx(cacheKey, 600, JSON.stringify(rows[0]));
    }
    
    res.json({ success: true, data: rows[0], cached: false });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Cache metrics endpoint
app.get('/metrics/cache', (req, res) => {
  const metrics = getCacheMetrics();
  res.json({
    success: true,
    data: metrics,
    timestamp: new Date().toISOString()
  });
});

// Reset cache metrics (for benchmarking)
app.post('/metrics/cache/reset', (req, res) => {
  resetCacheMetrics();
  res.json({
    success: true,
    message: 'Cache metrics reset successfully',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/admin/auth', authRoutes);
app.use('/api/admin/listings', listingsRoutes);
app.use('/api/admin/users', usersRoutes);
app.use('/api/admin/billing', billingRoutes);
app.use('/api/admin/analytics', analyticsRoutes);

// Traveler routes (public, no admin auth required)
app.use('/api/traveler', travelerRoutes);

// Kafka-first booking routes (NEW!)
app.use('/api/traveler', kafkaBookingRoutes);

// 404 handler
app.use(notFoundHandler);

// Error handler
app.use(errorHandler);

// Initialize connections and start server
const startServer = async () => {
  try {
    // Connect to databases
    await testMySQLConnection();
    await connectMongoDB();
    
    // Connect to Redis (optional - won't crash if unavailable)
    await connectRedis();
    
    // Connect to Kafka (optional)
    await connectKafka();
    
    // Start server
    app.listen(PORT, () => {
      console.log('========================================');
      console.log(`🚀 Admin Service running on port ${PORT}`);
      console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔗 Health check: http://localhost:${PORT}/health`);
      console.log('========================================');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully...');
  process.exit(0);
});

startServer();

module.exports = app;
