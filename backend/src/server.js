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

// Middleware
app.use(helmet());
app.use(compression());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  credentials: true
}));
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
