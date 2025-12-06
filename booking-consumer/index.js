/**
 * Booking Consumer Service
 * 
 * This microservice consumes booking requests from Kafka,
 * processes them (database transactions), and publishes results.
 * 
 * Demonstrates: Kafka Consumer, Producer-Consumer Pattern, Event-Driven Architecture
 */

require('dotenv').config();
const { Kafka } = require('kafkajs');
const mysql = require('mysql2/promise');

// ============================================================================
// KAFKA SETUP
// ============================================================================

const kafkaBroker = process.env.KAFKA_BROKER || 'localhost:9092';
console.log('🔧 Kafka broker:', kafkaBroker);

const kafka = new Kafka({
  clientId: 'booking-consumer',
  brokers: [kafkaBroker],
  retry: {
    initialRetryTime: 100,
    retries: 8
  }
});

const consumer = kafka.consumer({ 
  groupId: 'booking-processors',
  sessionTimeout: 30000,
  heartbeatInterval: 3000
});

const producer = kafka.producer();

// ============================================================================
// DATABASE SETUP
// ============================================================================

let db;

async function connectDatabase() {
  const dbConfig = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'kayak_user',
    password: process.env.DB_PASSWORD || 'kayak_pass_2024',
    database: process.env.DB_NAME || 'kayak_db'
  };
  
  console.log('🔧 Database config:', {
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.user,
    database: dbConfig.database
  });
  
  db = await mysql.createConnection(dbConfig);
  
  console.log('✓ Connected to MySQL database');
}

// ============================================================================
// BOOKING PROCESSING LOGIC
// ============================================================================

async function processFlightBooking(request) {
  const { request_id, user_id, flight_id, passengers, payment } = request;
  
  console.log(`\n📝 Processing flight booking: ${request_id}`);
  console.log(`   User: ${user_id}, Flight: ${flight_id}, Passengers: ${passengers}`);
  
  try {
    // BEGIN TRANSACTION
    await db.query('START TRANSACTION');
    
    // 1. Check flight availability (with row lock)
    const [flights] = await db.query(
      'SELECT * FROM flights WHERE flight_id = ? AND available_seats >= ? FOR UPDATE',
      [flight_id, passengers]
    );
    
    if (!flights || flights.length === 0) {
      throw new Error('NO_SEATS_AVAILABLE');
    }
    
    const flight = flights[0];
    
    // 2. Generate booking ID
    const booking_id = `BK${Date.now()}`;
    const confirmation_code = `CONF${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    
    // Derive dates/prices
    const start_date = new Date(flight.departure_datetime);
    const end_date = new Date(flight.arrival_datetime);
    const unit_price = Number(flight.ticket_price);
    const total_price = payment?.amount ?? unit_price * passengers;

    // 3. Insert booking (include required fields)
    await db.query(
      `INSERT INTO bookings 
       (booking_id, user_id, booking_type, reference_id, provider_name, start_date, end_date, quantity, unit_price, total_price, status, created_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [booking_id, user_id, 'FLIGHT', flight_id, flight.airline_name, start_date, end_date, passengers, unit_price, total_price, 'CONFIRMED']
    );
    
    // 4. Update flight seats
    await db.query(
      'UPDATE flights SET available_seats = available_seats - ? WHERE flight_id = ?',
      [passengers, flight_id]
    );
    
    // 5. Insert billing record (align with billing schema)
    const billing_id_flight = `BILL${Date.now()}`;
    await db.query(
      `INSERT INTO billing 
       (billing_id, user_id, booking_type, booking_id, total_amount, payment_method, transaction_status) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [billing_id_flight, user_id, 'FLIGHT', booking_id, total_price, (payment?.method || 'credit_card'), 'COMPLETED']
    );
    
    // COMMIT TRANSACTION
    await db.query('COMMIT');
    
    console.log(`✅ Booking successful: ${booking_id}`);
    
    // Get user email
    const [users] = await db.query('SELECT email, first_name, last_name FROM users WHERE user_id = ?', [user_id]);
    const user = users[0];
    
    // Return success result
    return {
      success: true,
      request_id,
      booking_id,
      confirmation_code,
      user_email: user.email,
      user_name: `${user.first_name} ${user.last_name}`,
      flight_details: {
        airline: flight.airline_name,
        departure: flight.departure_airport,
        arrival: flight.arrival_airport,
        departure_time: flight.departure_datetime,
        arrival_time: flight.arrival_datetime
      },
      total_price: total_price
    };
    
  } catch (error) {
    // ROLLBACK TRANSACTION
    await db.query('ROLLBACK');
    
    console.error(`❌ Booking failed: ${error.message}`);
    
    throw error;
  }
}

async function processHotelBooking(request) {
  const { request_id, user_id, hotel_id, check_in, check_out, rooms, payment } = request;
  
  console.log(`\n📝 Processing hotel booking: ${request_id}`);
  
  try {
    await db.query('START TRANSACTION');
    
    // Check hotel availability
    const [hotels] = await db.query(
      'SELECT * FROM hotels WHERE hotel_id = ? AND available_rooms >= ? FOR UPDATE',
      [hotel_id, rooms]
    );
    
    if (!hotels || hotels.length === 0) {
      throw new Error('NO_ROOMS_AVAILABLE');
    }
    
    const hotel = hotels[0];
    const booking_id = `BK${Date.now()}`;
    const confirmation_code = `CONF${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    
    // Calculate nights
    const nights = Math.ceil((new Date(check_out) - new Date(check_in)) / (1000 * 60 * 60 * 24));
    const unit_price = Number(hotel.price_per_night);
    const total_price = payment?.amount ?? unit_price * rooms * nights;
    
    // Insert booking
    await db.query(
      `INSERT INTO bookings 
       (booking_id, user_id, booking_type, reference_id, provider_name, start_date, end_date, quantity, unit_price, total_price, status, created_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [booking_id, user_id, 'HOTEL', hotel_id, hotel.hotel_name, check_in, check_out, rooms, unit_price, total_price, 'CONFIRMED']
    );
    
    // Update hotel rooms
    await db.query(
      'UPDATE hotels SET available_rooms = available_rooms - ? WHERE hotel_id = ?',
      [rooms, hotel_id]
    );
    
    // Insert billing (align with billing schema)
    const billing_id_hotel = `BILL${Date.now()}`;
    await db.query(
      `INSERT INTO billing 
       (billing_id, user_id, booking_type, booking_id, total_amount, payment_method, transaction_status) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [billing_id_hotel, user_id, 'HOTEL', booking_id, total_price, (payment?.method || 'credit_card'), 'COMPLETED']
    );
    
    await db.query('COMMIT');
    
    console.log(`✅ Hotel booking successful: ${booking_id}`);
    
    const [users] = await db.query('SELECT email, first_name, last_name FROM users WHERE user_id = ?', [user_id]);
    const user = users[0];
    
    return {
      success: true,
      request_id,
      booking_id,
      confirmation_code,
      user_email: user.email,
      user_name: `${user.first_name} ${user.last_name}`,
      hotel_details: {
        name: hotel.hotel_name,
        city: hotel.city,
        check_in,
        check_out,
        nights,
        rooms
      },
      total_price: total_price
    };
    
  } catch (error) {
    await db.query('ROLLBACK');
    console.error(`❌ Hotel booking failed: ${error.message}`);
    throw error;
  }
}

async function processCarBooking(request) {
  const { request_id, user_id, car_id, pickup_date, return_date, payment } = request;
  
  console.log(`\n📝 Processing car booking: ${request_id}`);
  
  try {
    await db.query('START TRANSACTION');
    
    // Check car availability
    const [cars] = await db.query(
      "SELECT * FROM cars WHERE car_id = ? AND availability_status = 'AVAILABLE' FOR UPDATE",
      [car_id]
    );
    
    if (!cars || cars.length === 0) {
      throw new Error('CAR_NOT_AVAILABLE');
    }
    
    const car = cars[0];
    const booking_id = `BK${Date.now()}`;
    const confirmation_code = `CONF${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    
    // Calculate days and pricing
    const days = Math.ceil((new Date(return_date) - new Date(pickup_date)) / (1000 * 60 * 60 * 24));
    const unit_price = Number(car.daily_rental_price);
    const total_price = payment?.amount ?? unit_price * days;
    
    // Insert booking (include unit_price)
    await db.query(
      `INSERT INTO bookings 
       (booking_id, user_id, booking_type, reference_id, provider_name, start_date, end_date, quantity, unit_price, total_price, status, created_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [booking_id, user_id, 'CAR', car_id, car.company_name, pickup_date, return_date, 1, unit_price, total_price, 'CONFIRMED']
    );
    
    // Update car availability
    await db.query(
      "UPDATE cars SET availability_status = 'RENTED' WHERE car_id = ?",
      [car_id]
    );
    
    // Insert billing (align with billing schema)
    const billing_id_car = `BILL${Date.now()}`;
    await db.query(
      `INSERT INTO billing 
       (billing_id, user_id, booking_type, booking_id, total_amount, payment_method, transaction_status) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [billing_id_car, user_id, 'CAR', booking_id, total_price, (payment?.method || 'credit_card'), 'COMPLETED']
    );
    
    await db.query('COMMIT');
    
    console.log(`✅ Car booking successful: ${booking_id}`);
    
    const [users] = await db.query('SELECT email, first_name, last_name FROM users WHERE user_id = ?', [user_id]);
    const user = users[0];
    
    return {
      success: true,
      request_id,
      booking_id,
      confirmation_code,
      user_email: user.email,
      user_name: `${user.first_name} ${user.last_name}`,
      car_details: {
        company: car.company_name,
        model: car.model,
        type: car.car_type,
        pickup_date,
        return_date,
        days
      },
      total_price: payment.amount
    };
    
  } catch (error) {
    await db.query('ROLLBACK');
    console.error(`❌ Car booking failed: ${error.message}`);
    throw error;
  }
}

// ============================================================================
// ERROR HANDLING
// ============================================================================

function getErrorMessage(code) {
  const messages = {
    'NO_SEATS_AVAILABLE': 'Flight is fully booked. Please choose another flight.',
    'NO_ROOMS_AVAILABLE': 'Hotel has no available rooms for selected dates.',
    'CAR_NOT_AVAILABLE': 'Car is not available for selected dates.',
    'PAYMENT_FAILED': 'Payment processing failed. Please try again.',
    'INVALID_USER': 'User account not found.',
    'INVALID_FLIGHT': 'Flight not found.',
    'INVALID_HOTEL': 'Hotel not found.',
    'INVALID_CAR': 'Car not found.'
  };
  return messages[code] || 'Booking failed due to an unexpected error.';
}

// ============================================================================
// KAFKA MESSAGE PROCESSING
// ============================================================================

async function processBookingRequest(message) {
  const request = JSON.parse(message.value.toString());
  
  console.log(`\n${'='.repeat(70)}`);
  console.log(`📨 Received booking request: ${request.request_id}`);
  console.log(`   Type: ${request.type}`);
  console.log(`   User: ${request.user_id}`);
  console.log(`${'='.repeat(70)}`);
  
  try {
    let result;
    
    // Process based on booking type
    switch (request.type) {
      case 'flight':
        result = await processFlightBooking(request);
        break;
      case 'hotel':
        result = await processHotelBooking(request);
        break;
      case 'car':
        result = await processCarBooking(request);
        break;
      default:
        throw new Error('INVALID_BOOKING_TYPE');
    }
    
    // Publish success to Kafka
    await producer.send({
      topic: 'booking-confirmed',
      messages: [{
        key: request.request_id,
        value: JSON.stringify({
          ...result,
          status: 'confirmed',
          user_id: request.user_id,
          booking_type: request.type,
          timestamp: new Date().toISOString()
        })
      }]
    });
    
    console.log(`✅ Published success to booking-confirmed topic`);
    
  } catch (error) {
    console.error(`❌ Error processing booking: ${error.message}`);
    
    // Publish failure to Kafka
    await producer.send({
      topic: 'booking-failed',
      messages: [{
        key: request.request_id,
        value: JSON.stringify({
          request_id: request.request_id,
          status: 'failed',
          user_id: request.user_id,
          booking_type: request.type,
          error_code: error.message,
          error_message: getErrorMessage(error.message),
          timestamp: new Date().toISOString()
        })
      }]
    });
    
    console.log(`📤 Published failure to booking-failed topic`);
  }
}

// ============================================================================
// MAIN CONSUMER LOOP
// ============================================================================

async function startConsumer() {
  try {
    // Connect to database
    await connectDatabase();
    
    // Connect Kafka consumer and producer
    await consumer.connect();
    await producer.connect();
    
    console.log('✓ Connected to Kafka');
    
    // Subscribe to booking-requests topic
    await consumer.subscribe({ 
      topic: 'booking-requests', 
      fromBeginning: false 
    });
    
    console.log('✓ Subscribed to booking-requests topic');
    console.log('\n🚀 Booking Consumer Service is running...');
    console.log('   Waiting for booking requests...\n');
    
    // Process messages
    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        await processBookingRequest(message);
      }
    });
    
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  }
}

// ============================================================================
// GRACEFUL SHUTDOWN
// ============================================================================

async function shutdown() {
  console.log('\n\n🛑 Shutting down gracefully...');
  
  try {
    await consumer.disconnect();
    await producer.disconnect();
    if (db) await db.end();
    console.log('✓ Disconnected from all services');
    process.exit(0);
  } catch (error) {
    console.error('Error during shutdown:', error);
    process.exit(1);
  }
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// ============================================================================
// START SERVICE
// ============================================================================

startConsumer();
