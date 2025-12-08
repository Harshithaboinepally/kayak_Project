const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const { connectRedis, redisClient } = require('./src/config/redis');
const { connectKafka, producer, consumer } = require('./src/config/kafka');

async function checkBackendConnections() {
  console.log('🔍 Checking Backend Kafka and Redis Connections...\n');
  
  let redisConnected = false;
  let kafkaConnected = false;

  // Test Redis
  try {
    console.log('📡 Testing Redis Connection...');
    await connectRedis();
    const client = getRedisClient();
    
    // Test a simple operation
    await client.set('backend:test', 'connected');
    const value = await client.get('backend:test');
    await client.del('backend:test');
    
    if (value === 'connected') {
      console.log('✅ Redis is CONNECTED and working!');
      console.log('   - Host: localhost:6379');
      console.log('   - Test operation: SUCCESS\n');
      redisConnected = true;
    }
  } catch (error) {
    console.error('❌ Redis Connection FAILED:');
    console.error(`   Error: ${error.message}\n`);
  }

  // Test Kafka
  try {
    console.log('📡 Testing Kafka Connection...');
    await connectKafka();
    
    // Try to get metadata
    const admin = require('./src/config/kafka').kafka.admin();
    await admin.connect();
    const topics = await admin.listTopics();
    await admin.disconnect();
    
    console.log('✅ Kafka is CONNECTED and working!');
    console.log('   - Broker: localhost:9092');
    console.log(`   - Available topics: ${topics.length}`);
    console.log(`   - Topics: ${topics.slice(0, 5).join(', ')}${topics.length > 5 ? '...' : ''}\n`);
    kafkaConnected = true;
  } catch (error) {
    console.error('❌ Kafka Connection FAILED:');
    console.error(`   Error: ${error.message}\n`);
  }

  // Summary
  console.log('=' .repeat(50));
  console.log('📊 BACKEND CONNECTION SUMMARY:');
  console.log('=' .repeat(50));
  console.log(`Redis:  ${redisConnected ? '✅ CONNECTED' : '❌ NOT CONNECTED'}`);
  console.log(`Kafka:  ${kafkaConnected ? '✅ CONNECTED' : '❌ NOT CONNECTED'}`);
  console.log('=' .repeat(50));

  if (redisConnected && kafkaConnected) {
    console.log('\n🎉 All systems operational!');
    process.exit(0);
  } else {
    console.log('\n⚠️  Some services are not connected!');
    process.exit(1);
  }
}

checkBackendConnections();

