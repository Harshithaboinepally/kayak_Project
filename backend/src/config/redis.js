const redis = require('redis');
require('dotenv').config();

// Get Redis host - explicitly log what we're connecting to
const redisHost = process.env.REDIS_HOST || 'localhost';
const redisPort = process.env.REDIS_PORT ? Number(process.env.REDIS_PORT) : 6379;

console.log(`🔧 Redis config: { host: '${redisHost}', port: ${redisPort} }`);

let redisClient = null;
let isConnected = false;

const createRedisClient = () => {
  return redis.createClient({
    socket: {
      host: redisHost,
      port: redisPort,
      reconnectStrategy: (retries) => {
        if (retries > 3) {
          console.warn('⚠️ Redis max retries reached, giving up');
          return false; // Stop retrying
        }
        return Math.min(retries * 500, 2000);
      }
    }
  });
};

const connectRedis = async () => {
  try {
    redisClient = createRedisClient();
    
    redisClient.on('connect', () => {
      console.log('✅ Redis connected successfully');
      isConnected = true;
    });

    redisClient.on('error', (err) => {
      console.error('❌ Redis connection error:', err.message);
      isConnected = false;
    });

    redisClient.on('end', () => {
      console.log('Redis connection closed');
      isConnected = false;
    });

    await redisClient.connect();
    return redisClient;
  } catch (error) {
    console.error('❌ Failed to connect to Redis:', error.message);
    console.warn('⚠️ Server will continue WITHOUT Redis caching');
    isConnected = false;
    return null; // Don't throw - allow server to start without Redis
  }
};

const getRedisClient = () => {
  return isConnected ? redisClient : null;
};

module.exports = { redisClient: getRedisClient, connectRedis, isConnected };
