/**
 * Kafka-First Booking Routes
 * 
 * This file implements the new Kafka-first architecture where
 * the backend acts as a Kafka PRODUCER, publishing booking requests
 * to Kafka instead of directly writing to the database.
 * 
 * Flow: User → Backend (Producer) → Kafka → Booking Consumer → Database
 */

const express = require('express');
const router = express.Router();
const { Kafka } = require('kafkajs');
const { mysqlPool } = require('../src/config/database');

// ============================================================================
// KAFKA PRODUCER SETUP
// ============================================================================

const kafka = new Kafka({
  clientId: 'kayak-backend',
  brokers: [process.env.KAFKA_BROKERS || 'localhost:9092'],
  retry: {
    initialRetryTime: 100,
    retries: 8
  }
});

const producer = kafka.producer();

let producerReady = false;

// Initialize producer
(async () => {
  try {
    await producer.connect();
    producerReady = true;
    console.log('✓ Kafka producer connected');
  } catch (error) {
    console.error('Failed to connect Kafka producer:', error);
  }
})();

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function generateRequestId() {
  return `REQ${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

async function validateUser(user_id) {
  const [users] = await mysqlPool.query('SELECT * FROM users WHERE user_id = ?', [user_id]);
  return users && users.length > 0 ? users[0] : null;
}

async function validateFlight(flight_id) {
  const [flights] = await mysqlPool.query('SELECT * FROM flights WHERE flight_id = ?', [flight_id]);
  return flights && flights.length > 0 ? flights[0] : null;
}

async function validateHotel(hotel_id) {
  const [hotels] = await mysqlPool.query('SELECT * FROM hotels WHERE hotel_id = ?', [hotel_id]);
  return hotels && hotels.length > 0 ? hotels[0] : null;
}

async function validateCar(car_id) {
  const [cars] = await mysqlPool.query('SELECT * FROM cars WHERE car_id = ?', [car_id]);
  return cars && cars.length > 0 ? cars[0] : null;
}

// ============================================================================
// BOOKING ROUTES (KAFKA PRODUCERS)
// ============================================================================

/**
 * POST /api/traveler/bookings/flight
 * Create a flight booking request (publishes to Kafka)
 */
router.post('/bookings/flight', async (req, res) => {
  try {
    const { user_id, flight_id, passengers, payment } = req.body;
    
    // Validate required fields
    if (!user_id || !flight_id || !passengers || !payment) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: user_id, flight_id, passengers, payment'
      });
    }
    
    // Check if producer is ready
    if (!producerReady) {
      return res.status(503).json({
        success: false,
        error: 'Booking service temporarily unavailable. Please try again.'
      });
    }
    
    // Validate user exists
    const user = await validateUser(user_id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    // Validate flight exists
    const flight = await validateFlight(flight_id);
    if (!flight) {
      return res.status(404).json({
        success: false,
        error: 'Flight not found'
      });
    }
    
    // Check basic availability (quick check, real check in consumer)
    if (flight.available_seats < passengers) {
      return res.status(400).json({
        success: false,
        error: 'Not enough seats available'
      });
    }
    
    // Generate request ID
    const request_id = generateRequestId();
    
    // Create booking request message
    const bookingRequest = {
      request_id,
      type: 'flight',
      user_id,
      flight_id,
      passengers,
      payment: {
        method: payment.method || 'credit_card',
        amount: parseFloat(payment.amount)
      },
      timestamp: new Date().toISOString(),
      status: 'pending'
    };
    
    // Publish to Kafka (PRODUCER)
    await producer.send({
      topic: 'booking-requests',
      messages: [{
        key: request_id,
        value: JSON.stringify(bookingRequest),
        headers: {
          'user-id': user_id.toString(),
          'booking-type': 'flight'
        }
      }]
    });
    
    console.log(`✓ Published flight booking request: ${request_id}`);
    
    // Return immediately with 202 Accepted (async processing)
    res.status(202).json({
      success: true,
      request_id,
      status: 'processing',
      message: 'Booking request received and queued for processing',
      estimated_time: '2-5 seconds'
    });
    
  } catch (error) {
    console.error('Error publishing flight booking request:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process booking request'
    });
  }
});

/**
 * POST /api/traveler/bookings/hotel
 * Create a hotel booking request (publishes to Kafka)
 */
router.post('/bookings/hotel', async (req, res) => {
  try {
    const { user_id, hotel_id, check_in, check_out, rooms, payment } = req.body;
    
    if (!user_id || !hotel_id || !check_in || !check_out || !rooms || !payment) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }
    
    if (!producerReady) {
      return res.status(503).json({
        success: false,
        error: 'Booking service temporarily unavailable'
      });
    }
    
    // Validate user and hotel
    const user = await validateUser(user_id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    const hotel = await validateHotel(hotel_id);
    if (!hotel) {
      return res.status(404).json({ success: false, error: 'Hotel not found' });
    }
    
    if (hotel.available_rooms < rooms) {
      return res.status(400).json({ success: false, error: 'Not enough rooms available' });
    }
    
    const request_id = generateRequestId();
    
    const bookingRequest = {
      request_id,
      type: 'hotel',
      user_id,
      hotel_id,
      check_in,
      check_out,
      rooms,
      payment: {
        method: payment.method || 'credit_card',
        amount: parseFloat(payment.amount)
      },
      timestamp: new Date().toISOString(),
      status: 'pending'
    };
    
    await producer.send({
      topic: 'booking-requests',
      messages: [{
        key: request_id,
        value: JSON.stringify(bookingRequest),
        headers: {
          'user-id': user_id.toString(),
          'booking-type': 'hotel'
        }
      }]
    });
    
    console.log(`✓ Published hotel booking request: ${request_id}`);
    
    res.status(202).json({
      success: true,
      request_id,
      status: 'processing',
      message: 'Hotel booking request received and queued',
      estimated_time: '2-5 seconds'
    });
    
  } catch (error) {
    console.error('Error publishing hotel booking request:', error);
    res.status(500).json({ success: false, error: 'Failed to process booking request' });
  }
});

/**
 * POST /api/traveler/bookings/car
 * Create a car booking request (publishes to Kafka)
 */
router.post('/bookings/car', async (req, res) => {
  try {
    const { user_id, car_id, pickup_date, return_date, payment } = req.body;
    
    if (!user_id || !car_id || !pickup_date || !return_date || !payment) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }
    
    if (!producerReady) {
      return res.status(503).json({
        success: false,
        error: 'Booking service temporarily unavailable'
      });
    }
    
    // Validate user and car
    const user = await validateUser(user_id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    const car = await validateCar(car_id);
    if (!car) {
      return res.status(404).json({ success: false, error: 'Car not found' });
    }
    
    if (!car.availability) {
      return res.status(400).json({ success: false, error: 'Car not available' });
    }
    
    const request_id = generateRequestId();
    
    const bookingRequest = {
      request_id,
      type: 'car',
      user_id,
      car_id,
      pickup_date,
      return_date,
      payment: {
        method: payment.method || 'credit_card',
        amount: parseFloat(payment.amount)
      },
      timestamp: new Date().toISOString(),
      status: 'pending'
    };
    
    await producer.send({
      topic: 'booking-requests',
      messages: [{
        key: request_id,
        value: JSON.stringify(bookingRequest),
        headers: {
          'user-id': user_id.toString(),
          'booking-type': 'car'
        }
      }]
    });
    
    console.log(`✓ Published car booking request: ${request_id}`);
    
    res.status(202).json({
      success: true,
      request_id,
      status: 'processing',
      message: 'Car booking request received and queued',
      estimated_time: '2-5 seconds'
    });
    
  } catch (error) {
    console.error('Error publishing car booking request:', error);
    res.status(500).json({ success: false, error: 'Failed to process booking request' });
  }
});

/**
 * GET /api/traveler/bookings/status/:request_id
 * Check status of a booking request
 */
router.get('/bookings/status/:request_id', async (req, res) => {
  try {
    const { request_id } = req.params;
    
    // Check if booking exists in database (processed by consumer)
    const [bookings] = await mysqlPool.query(
      'SELECT * FROM bookings WHERE booking_id LIKE ?',
      [`%${request_id.split('_')[0]}%`]
    );
    
    if (bookings && bookings.length > 0) {
      const booking = bookings[0];
      res.json({
        success: true,
        request_id,
        status: 'confirmed',
        booking_id: booking.booking_id,
        message: 'Booking completed successfully'
      });
    } else {
      // Still processing or failed
      res.json({
        success: true,
        request_id,
        status: 'processing',
        message: 'Booking is being processed'
      });
    }
    
  } catch (error) {
    console.error('Error checking booking status:', error);
    res.status(500).json({ success: false, error: 'Failed to check status' });
  }
});

// ============================================================================
// GRACEFUL SHUTDOWN
// ============================================================================

process.on('SIGTERM', async () => {
  console.log('Disconnecting Kafka producer...');
  await producer.disconnect();
});

module.exports = router;
