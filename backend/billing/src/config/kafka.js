const { Kafka } = require('kafkajs');
require('dotenv').config();

const brokersEnv = process.env.KAFKA_BROKERS || process.env.KAFKA_BROKER || '';
const brokers = brokersEnv
  .split(',')
  .map(b => b.trim())
  .filter(Boolean);

// If no brokers configured, export a "disabled" Kafka stub
if (!brokers.length) {
  console.log('⚠️ Kafka disabled (no KAFKA_BROKERS set)');

  module.exports = {
    kafka: null,
    producer: {
      connect: async () => {},
      send: async () => {},
      disconnect: async () => {}
    },
    consumer: {
      connect: async () => {},
      subscribe: async () => {},
      run: async () => {},
      disconnect: async () => {}
    }
  };
} else {
  console.log('✅ Kafka enabled with brokers:', brokers);

  const kafka = new Kafka({
    clientId: process.env.KAFKA_CLIENT_ID || 'billing-service',
    brokers
  });

  const producer = kafka.producer();
  const consumer = kafka.consumer({ 
    groupId: process.env.KAFKA_GROUP_ID || 'billing-consumer-group'
  });

  module.exports = { kafka, producer, consumer };
}
