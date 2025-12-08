/**
 * Seed script to populate database with 10,000+ random records
 * For JMeter performance testing
 */

require('dotenv').config();
const mysql = require('mysql2/promise');

const config = {
  host: process.env.MYSQL_HOST || 'localhost',
  port: process.env.MYSQL_PORT || 3306,
  user: process.env.MYSQL_USER || 'kayak_user',
  password: process.env.MYSQL_PASSWORD || 'kayak_pass_2024',
  database: process.env.MYSQL_DATABASE || 'kayak_db'
};

// Random data generators
const randomCity = () => {
  const cities = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 
    'San Antonio', 'San Diego', 'Dallas', 'San Jose', 'Austin', 'Jacksonville', 'Fort Worth',
    'Columbus', 'Charlotte', 'San Francisco', 'Indianapolis', 'Seattle', 'Denver', 'Boston',
    'Miami', 'Atlanta', 'Las Vegas', 'Orlando', 'Tampa', 'Portland', 'Detroit', 'Nashville'];
  return cities[Math.floor(Math.random() * cities.length)];
};

const randomAirline = () => {
  const airlines = ['Delta', 'United', 'American', 'Southwest', 'JetBlue', 'Alaska', 'Spirit', 'Frontier'];
  return airlines[Math.floor(Math.random() * airlines.length)];
};

const randomHotelName = () => {
  const prefixes = ['Grand', 'Royal', 'Luxury', 'Premium', 'Elite', 'Classic', 'Modern', 'Coastal'];
  const types = ['Hotel', 'Inn', 'Resort', 'Suites', 'Lodge', 'Plaza', 'Palace', 'Tower'];
  return `${prefixes[Math.floor(Math.random() * prefixes.length)]} ${types[Math.floor(Math.random() * types.length)]}`;
};

const randomCarCompany = () => {
  const companies = ['Hertz', 'Enterprise', 'Avis', 'Budget', 'National', 'Alamo', 'Dollar', 'Thrifty'];
  return companies[Math.floor(Math.random() * companies.length)];
};

const randomCarType = () => {
  const types = ['Economy', 'Compact', 'Midsize', 'Full-size', 'SUV', 'Luxury', 'Minivan', 'Convertible'];
  return types[Math.floor(Math.random() * types.length)];
};

const randomPrice = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const randomDate = (daysAhead = 365) => {
  const date = new Date();
  date.setDate(date.getDate() + Math.floor(Math.random() * daysAhead));
  return date.toISOString().split('T')[0];
};

const randomEmail = (i) => `user${i}@test.com`;
const randomName = () => {
  const firstNames = ['John', 'Jane', 'Mike', 'Sarah', 'David', 'Emma', 'Chris', 'Lisa', 'Tom', 'Amy'];
  const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis'];
  return {
    first: firstNames[Math.floor(Math.random() * firstNames.length)],
    last: lastNames[Math.floor(Math.random() * lastNames.length)]
  };
};

async function seedDatabase() {
  console.log('🚀 Starting database seeding with 10,000+ records...\n');
  
  const connection = await mysql.createConnection(config);
  
  try {
    // Create tables if not exist
    console.log('📋 Creating tables...');
    
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS flights (
        id INT AUTO_INCREMENT PRIMARY KEY,
        flight_number VARCHAR(20),
        airline VARCHAR(100),
        origin VARCHAR(100),
        destination VARCHAR(100),
        departure_date DATE,
        departure_time TIME,
        arrival_time TIME,
        price DECIMAL(10,2),
        seats_available INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS hotels (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(200),
        city VARCHAR(100),
        address VARCHAR(300),
        rating DECIMAL(2,1),
        price_per_night DECIMAL(10,2),
        rooms_available INT,
        amenities TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS cars (
        id INT AUTO_INCREMENT PRIMARY KEY,
        company VARCHAR(100),
        car_type VARCHAR(50),
        model VARCHAR(100),
        city VARCHAR(100),
        price_per_day DECIMAL(10,2),
        available BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) UNIQUE,
        password VARCHAR(255),
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        phone VARCHAR(20),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS bookings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        booking_type ENUM('flight', 'hotel', 'car'),
        item_id INT,
        booking_date DATE,
        total_price DECIMAL(10,2),
        status ENUM('pending', 'confirmed', 'cancelled') DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await connection.execute('DELETE FROM bookings');
    await connection.execute('DELETE FROM flights');
    await connection.execute('DELETE FROM hotels');
    await connection.execute('DELETE FROM cars');
    await connection.execute('DELETE FROM users WHERE email LIKE "user%@test.com"');

    // Seed Flights (3,000 records)
    console.log('✈️  Seeding 3,000 flights...');
    const flightValues = [];
    for (let i = 0; i < 3000; i++) {
      const origin = randomCity();
      let dest = randomCity();
      while (dest === origin) dest = randomCity();
      
      flightValues.push([
        `FL${String(i + 1000).padStart(4, '0')}`,
        randomAirline(),
        origin,
        dest,
        randomDate(180),
        `${String(Math.floor(Math.random() * 24)).padStart(2, '0')}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}:00`,
        `${String(Math.floor(Math.random() * 24)).padStart(2, '0')}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}:00`,
        randomPrice(99, 999),
        randomPrice(10, 200)
      ]);
    }
    
    // Batch insert flights
    for (let i = 0; i < flightValues.length; i += 500) {
      const batch = flightValues.slice(i, i + 500);
      const placeholders = batch.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
      await connection.execute(
        `INSERT INTO flights (flight_number, airline, origin, destination, departure_date, departure_time, arrival_time, price, seats_available) VALUES ${placeholders}`,
        batch.flat()
      );
      process.stdout.write(`\r   Progress: ${Math.min(i + 500, flightValues.length)}/${flightValues.length}`);
    }
    console.log(' ✅');

    // Seed Hotels (3,000 records)
    console.log('🏨 Seeding 3,000 hotels...');
    const hotelValues = [];
    for (let i = 0; i < 3000; i++) {
      hotelValues.push([
        `${randomHotelName()} ${randomCity()}`,
        randomCity(),
        `${randomPrice(100, 9999)} Main Street`,
        (Math.random() * 2 + 3).toFixed(1),
        randomPrice(79, 499),
        randomPrice(5, 100),
        JSON.stringify(['WiFi', 'Pool', 'Gym', 'Parking'].slice(0, Math.floor(Math.random() * 4) + 1))
      ]);
    }
    
    for (let i = 0; i < hotelValues.length; i += 500) {
      const batch = hotelValues.slice(i, i + 500);
      const placeholders = batch.map(() => '(?, ?, ?, ?, ?, ?, ?)').join(', ');
      await connection.execute(
        `INSERT INTO hotels (name, city, address, rating, price_per_night, rooms_available, amenities) VALUES ${placeholders}`,
        batch.flat()
      );
      process.stdout.write(`\r   Progress: ${Math.min(i + 500, hotelValues.length)}/${hotelValues.length}`);
    }
    console.log(' ✅');

    // Seed Cars (3,000 records)
    console.log('🚗 Seeding 3,000 cars...');
    const carModels = ['Toyota Camry', 'Honda Civic', 'Ford Fusion', 'Chevy Malibu', 'Nissan Altima', 
      'BMW 3 Series', 'Mercedes C-Class', 'Tesla Model 3', 'Jeep Grand Cherokee', 'Ford Explorer'];
    
    const carValues = [];
    for (let i = 0; i < 3000; i++) {
      carValues.push([
        randomCarCompany(),
        randomCarType(),
        carModels[Math.floor(Math.random() * carModels.length)],
        randomCity(),
        randomPrice(29, 199),
        Math.random() > 0.1
      ]);
    }
    
    for (let i = 0; i < carValues.length; i += 500) {
      const batch = carValues.slice(i, i + 500);
      const placeholders = batch.map(() => '(?, ?, ?, ?, ?, ?)').join(', ');
      await connection.execute(
        `INSERT INTO cars (company, car_type, model, city, price_per_day, available) VALUES ${placeholders}`,
        batch.flat()
      );
      process.stdout.write(`\r   Progress: ${Math.min(i + 500, carValues.length)}/${carValues.length}`);
    }
    console.log(' ✅');

    // Seed Users (1,000 records)
    console.log('👤 Seeding 1,000 users...');
    const userValues = [];
    for (let i = 0; i < 1000; i++) {
      const name = randomName();
      userValues.push([
        randomEmail(i),
        '$2b$10$abcdefghijklmnopqrstuv', // Hashed password placeholder
        name.first,
        name.last,
        `555-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`
      ]);
    }
    
    for (let i = 0; i < userValues.length; i += 500) {
      const batch = userValues.slice(i, i + 500);
      const placeholders = batch.map(() => '(?, ?, ?, ?, ?)').join(', ');
      await connection.execute(
        `INSERT INTO users (email, password, first_name, last_name, phone) VALUES ${placeholders}`,
        batch.flat()
      );
      process.stdout.write(`\r   Progress: ${Math.min(i + 500, userValues.length)}/${userValues.length}`);
    }
    console.log(' ✅');

    // Seed Bookings (2,000 records)
    console.log('📝 Seeding 2,000 bookings...');
    const bookingTypes = ['flight', 'hotel', 'car'];
    const statuses = ['pending', 'confirmed', 'cancelled'];
    
    for (let i = 0; i < 2000; i += 500) {
      const batch = [];
      for (let j = 0; j < 500 && i + j < 2000; j++) {
        batch.push([
          Math.floor(Math.random() * 1000) + 1,
          bookingTypes[Math.floor(Math.random() * bookingTypes.length)],
          Math.floor(Math.random() * 3000) + 1,
          randomDate(30),
          randomPrice(100, 2000),
          statuses[Math.floor(Math.random() * statuses.length)]
        ]);
      }
      const placeholders = batch.map(() => '(?, ?, ?, ?, ?, ?)').join(', ');
      await connection.execute(
        `INSERT INTO bookings (user_id, booking_type, item_id, booking_date, total_price, status) VALUES ${placeholders}`,
        batch.flat()
      );
      process.stdout.write(`\r   Progress: ${Math.min(i + 500, 2000)}/2000`);
    }
    console.log(' ✅');

    // Verify counts
    console.log('\n📊 Verifying record counts:');
    const [flights] = await connection.execute('SELECT COUNT(*) as count FROM flights');
    const [hotels] = await connection.execute('SELECT COUNT(*) as count FROM hotels');
    const [cars] = await connection.execute('SELECT COUNT(*) as count FROM cars');
    const [users] = await connection.execute('SELECT COUNT(*) as count FROM users');
    const [bookings] = await connection.execute('SELECT COUNT(*) as count FROM bookings');
    
    console.log(`   ✈️  Flights:  ${flights[0].count}`);
    console.log(`   🏨 Hotels:   ${hotels[0].count}`);
    console.log(`   🚗 Cars:     ${cars[0].count}`);
    console.log(`   👤 Users:    ${users[0].count}`);
    console.log(`   📝 Bookings: ${bookings[0].count}`);
    
    const total = flights[0].count + hotels[0].count + cars[0].count + users[0].count + bookings[0].count;
    console.log(`\n   📈 TOTAL: ${total} records`);

    console.log('\n✅ Database seeding completed successfully!');
    
  } catch (error) {
    console.error('❌ Error seeding database:', error.message);
  } finally {
    await connection.end();
  }
}

seedDatabase();

