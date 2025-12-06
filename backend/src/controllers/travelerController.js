const { mysqlPool } = require('../config/database');
const bcrypt = require('bcryptjs');
const Booking = require('../models/Booking');

const travelerController = {
  // Register new traveler user
  registerUser: async (req, res) => {
    const connection = await mysqlPool.getConnection();
    try {
      await connection.beginTransaction();

      const { 
        first_name, 
        last_name, 
        email, 
        password, 
        phone,
        ssn,
        profile_picture_url
      } = req.body;

      // Validate required fields
      if (!first_name || !last_name || !email || !password) {
        return res.status(400).json({
          success: false,
          message: 'First name, last_name, email, and password are required'
        });
      }

      // Check if email already exists
      const [existing] = await connection.execute(
        'SELECT user_id FROM users WHERE email = ?',
        [email]
      );

      if (existing.length > 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Email already registered'
        });
      }

      // Use provided SSN or generate one
      let userId;
      if (ssn && /^\d{3}-\d{2}-\d{4}$/.test(ssn)) {
        // Validate provided SSN is unique
        const [check] = await connection.execute(
          'SELECT user_id FROM users WHERE user_id = ?',
          [ssn]
        );
        if (check.length > 0) {
          await connection.rollback();
          return res.status(400).json({
            success: false,
            message: 'SSN already registered'
          });
        }
        userId = ssn;
      } else {
        // Generate SSN-format user_id (XXX-XX-XXXX)
        const generateSSN = () => {
          const part1 = Math.floor(100 + Math.random() * 900); // 100-999
          const part2 = Math.floor(10 + Math.random() * 90);   // 10-99
          const part3 = Math.floor(1000 + Math.random() * 9000); // 1000-9999
          return `${part1}-${part2}-${part3}`;
        };

        userId = generateSSN();
        
        // Ensure unique SSN
        let attempts = 0;
        while (attempts < 10) {
          const [check] = await connection.execute(
            'SELECT user_id FROM users WHERE user_id = ?',
            [userId]
          );
          if (check.length === 0) break;
          userId = generateSSN();
          attempts++;
        }
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Insert user
      await connection.execute(
        `INSERT INTO users (user_id, first_name, last_name, email, password, phone_number, profile_image, is_active, created_at) 
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, NOW())`,
        [userId, first_name, last_name, email, hashedPassword, phone || null, profile_picture_url || null]
      );

      await connection.commit();

      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: {
          user_id: userId,
          email,
          first_name,
          last_name,
          phone: phone || null
        }
      });
    } catch (error) {
      await connection.rollback();
      console.error('Register user error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to register user',
        error: error.message
      });
    } finally {
      connection.release();
    }
  },

  // Login traveler user
  loginUser: async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Email and password are required'
        });
      }

      // Find user by email
      const [users] = await mysqlPool.execute(
        'SELECT user_id, first_name, last_name, email, password, phone_number FROM users WHERE email = ? AND is_active = 1',
        [email]
      );

      if (users.length === 0) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      const user = users[0];

      // Verify password
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      // Return user data (without password)
      res.json({
        success: true,
        message: 'Login successful',
        data: {
          user_id: user.user_id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
          phone: user.phone_number
        }
      });
    } catch (error) {
      console.error('Login user error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to login',
        error: error.message
      });
    }
  },

  // Create booking
  createBooking: async (req, res) => {
    const connection = await mysqlPool.getConnection();
    try {
      await connection.beginTransaction();

      const {
        user_id,
        booking_type, // 'FLIGHT', 'HOTEL', 'CAR'
        reference_id, // flight_id, hotel_id, car_id
        provider_name,
        start_date,
        end_date,
        quantity,
        unit_price,
        total_price,
        traveler_details,
        special_requests
      } = req.body;

      // Validate required fields
      if (!user_id || !booking_type || !reference_id || !start_date || !unit_price || !total_price) {
        return res.status(400).json({
          success: false,
          message: 'Missing required booking fields'
        });
      }

      // Verify user exists
      const [users] = await connection.execute(
        'SELECT user_id FROM users WHERE user_id = ?',
        [user_id]
      );

      if (users.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Check availability and reduce inventory
      const bookingTypeUpper = booking_type.toUpperCase();
      
      if (bookingTypeUpper === 'FLIGHT') {
        const [flights] = await connection.execute(
          'SELECT available_seats FROM flights WHERE flight_id = ? FOR UPDATE',
          [reference_id]
        );
        
        if (flights.length === 0) {
          await connection.rollback();
          return res.status(404).json({
            success: false,
            message: 'Flight not found'
          });
        }
        
        if (flights[0].available_seats < (quantity || 1)) {
          await connection.rollback();
          return res.status(400).json({
            success: false,
            message: 'Not enough seats available'
          });
        }
        
        // Reduce available seats
        await connection.execute(
          'UPDATE flights SET available_seats = available_seats - ? WHERE flight_id = ?',
          [quantity || 1, reference_id]
        );
      } else if (bookingTypeUpper === 'HOTEL') {
        const [hotels] = await connection.execute(
          'SELECT available_rooms FROM hotels WHERE hotel_id = ? FOR UPDATE',
          [reference_id]
        );
        
        if (hotels.length === 0) {
          await connection.rollback();
          return res.status(404).json({
            success: false,
            message: 'Hotel not found'
          });
        }
        
        if (hotels[0].available_rooms < (quantity || 1)) {
          await connection.rollback();
          return res.status(400).json({
            success: false,
            message: 'Not enough rooms available'
          });
        }
        
        // Check for date conflicts - count how many rooms are booked for these dates
        const [bookedRooms] = await connection.execute(
          `SELECT COALESCE(SUM(quantity), 0) as booked_count FROM bookings 
           WHERE booking_type = 'HOTEL' 
             AND reference_id = ? 
             AND status IN ('CONFIRMED', 'PENDING')
             AND (
               (start_date <= ? AND end_date >= ?)
               OR (start_date <= ? AND end_date >= ?)
               OR (start_date >= ? AND end_date <= ?)
             )`,
          [reference_id, end_date, start_date, end_date, end_date, start_date, end_date]
        );
        
        const availableForDates = hotels[0].available_rooms - (bookedRooms[0].booked_count || 0);
        
        if (availableForDates < (quantity || 1)) {
          await connection.rollback();
          return res.status(400).json({
            success: false,
            message: `Only ${availableForDates} room(s) available for the selected dates. Please choose different dates or reduce room count.`
          });
        }
        
        // Don't reduce available_rooms permanently - bookings table tracks date-specific reservations
      } else if (bookingTypeUpper === 'CAR') {
        const [cars] = await connection.execute(
          'SELECT car_id, is_active FROM cars WHERE car_id = ? FOR UPDATE',
          [reference_id]
        );
        
        if (cars.length === 0) {
          await connection.rollback();
          return res.status(404).json({
            success: false,
            message: 'Car not found'
          });
        }
        
        if (!cars[0].is_active) {
          await connection.rollback();
          return res.status(400).json({
            success: false,
            message: 'Car not available'
          });
        }
        
        // Check for date conflicts with existing bookings
        const [conflicts] = await connection.execute(
          `SELECT booking_id FROM bookings 
           WHERE booking_type = 'CAR' 
             AND reference_id = ? 
             AND status IN ('CONFIRMED', 'PENDING')
             AND (
               (start_date <= ? AND end_date >= ?)
               OR (start_date <= ? AND end_date >= ?)
               OR (start_date >= ? AND end_date <= ?)
             )`,
          [reference_id, end_date, start_date, end_date, end_date, start_date, end_date]
        );
        
        if (conflicts.length > 0) {
          await connection.rollback();
          return res.status(400).json({
            success: false,
            message: 'Car is already booked for the selected dates. Please choose different dates.'
          });
        }
        
        // Don't update car status - allow multiple bookings for different dates
        // The car remains available, bookings table tracks date-specific reservations
      }

      // Create booking
      const bookingId = 'BK-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6).toUpperCase();
      
      const travelerJson = typeof traveler_details === 'string' 
        ? traveler_details 
        : JSON.stringify(traveler_details || []);

      await connection.execute(
        `INSERT INTO bookings (
          booking_id, user_id, booking_type, reference_id, provider_name,
          start_date, end_date, quantity, unit_price, total_price,
          status, payment_status, traveler_details, special_requests
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'CONFIRMED', 'PAID', ?, ?)`,
        [
          bookingId,
          user_id,
          bookingTypeUpper,
          reference_id,
          provider_name || null,
          start_date,
          end_date || null,
          quantity || 1,
          unit_price,
          total_price,
          travelerJson,
          special_requests || null
        ]
      );

      // Create billing record (billing_id auto-increments)
      const [billingResult] = await connection.execute(
        `INSERT INTO billing (
          user_id, booking_type, booking_id, 
          transaction_date, total_amount, payment_method, transaction_status
        ) VALUES (?, ?, ?, NOW(), ?, 'Credit Card', 'COMPLETED')`,
        [user_id, bookingTypeUpper, bookingId, total_price]
      );

      const billingId = billingResult.insertId;

      await connection.commit();

      res.status(201).json({
        success: true,
        message: 'Booking created successfully',
        data: {
          booking_id: bookingId,
          confirmation_number: bookingId,
          billing_id: billingId
        }
      });
    } catch (error) {
      await connection.rollback();
      console.error('Create booking error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create booking',
        error: error.message
      });
    } finally {
      connection.release();
    }
  },

  // Get user bookings
  getUserBookings: async (req, res) => {
    try {
      const { userId } = req.params;

      const [bookings] = await mysqlPool.execute(
        `SELECT 
          b.*,
          CASE 
            WHEN b.booking_type = 'FLIGHT' THEN f.airline_name
            WHEN b.booking_type = 'HOTEL' THEN h.hotel_name
            WHEN b.booking_type = 'CAR' THEN c.company_name
          END as name,
          CASE 
            WHEN b.booking_type = 'FLIGHT' THEN f.departure_airport
          END as departure_airport,
          CASE 
            WHEN b.booking_type = 'FLIGHT' THEN f.arrival_airport
          END as arrival_airport,
          CASE 
            WHEN b.booking_type = 'HOTEL' THEN h.city
          END as location,
          CASE 
            WHEN b.booking_type = 'CAR' THEN c.model
          END as model
        FROM bookings b
        LEFT JOIN flights f ON b.booking_type = 'FLIGHT' AND b.reference_id = f.flight_id
        LEFT JOIN hotels h ON b.booking_type = 'HOTEL' AND b.reference_id = h.hotel_id
        LEFT JOIN cars c ON b.booking_type = 'CAR' AND b.reference_id = c.car_id
        WHERE b.user_id = ?
        ORDER BY b.created_at DESC`,
        [userId]
      );

      // Parse traveler_details JSON
      const parsedBookings = bookings.map(b => ({
        ...b,
        traveler_details: typeof b.traveler_details === 'string' 
          ? JSON.parse(b.traveler_details) 
          : b.traveler_details
      }));

      res.json({
        success: true,
        message: 'Bookings retrieved successfully',
        data: parsedBookings
      });
    } catch (error) {
      console.error('Get user bookings error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve bookings',
        error: error.message
      });
    }
  },

  // Cancel booking
  cancelBooking: async (req, res) => {
    const connection = await mysqlPool.getConnection();
    try {
      await connection.beginTransaction();

      const { bookingId } = req.params;

      // Get booking details
      const [bookings] = await connection.execute(
        'SELECT * FROM bookings WHERE booking_id = ? FOR UPDATE',
        [bookingId]
      );

      if (bookings.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          success: false,
          message: 'Booking not found'
        });
      }

      const booking = bookings[0];

      if (booking.status === 'CANCELLED') {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Booking already cancelled'
        });
      }

      // Update booking status
      await connection.execute(
        'UPDATE bookings SET status = "CANCELLED" WHERE booking_id = ?',
        [bookingId]
      );

      // Restore inventory
      if (booking.booking_type === 'FLIGHT') {
        await connection.execute(
          'UPDATE flights SET available_seats = available_seats + ? WHERE flight_id = ?',
          [booking.quantity, booking.reference_id]
        );
      } else if (booking.booking_type === 'HOTEL') {
        await connection.execute(
          'UPDATE hotels SET available_rooms = available_rooms + ? WHERE hotel_id = ?',
          [booking.quantity, booking.reference_id]
        );
      } else if (booking.booking_type === 'CAR') {
        await connection.execute(
          'UPDATE cars SET availability_status = "AVAILABLE" WHERE car_id = ?',
          [booking.reference_id]
        );
      }

      // Update billing status
      await connection.execute(
        'UPDATE billing SET transaction_status = "REFUNDED" WHERE booking_id = ?',
        [bookingId]
      );

      await connection.commit();

      res.json({
        success: true,
        message: 'Booking cancelled successfully'
      });
    } catch (error) {
      await connection.rollback();
      console.error('Cancel booking error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to cancel booking',
        error: error.message
      });
    } finally {
      connection.release();
    }
  },

  // Update user profile
  updateProfile: async (req, res) => {
    const connection = await mysqlPool.getConnection();
    try {
      const { userId } = req.params;
      const {
        first_name,
        last_name,
        phone,
        address,
        city,
        state,
        zip_code,
        profile_image
      } = req.body;

      // Build update query dynamically
      const updates = [];
      const params = [];

      if (first_name !== undefined) { updates.push('first_name = ?'); params.push(first_name); }
      if (last_name !== undefined) { updates.push('last_name = ?'); params.push(last_name); }
      if (phone !== undefined) { updates.push('phone_number = ?'); params.push(phone); }
      if (address !== undefined) { updates.push('address = ?'); params.push(address); }
      if (city !== undefined) { updates.push('city = ?'); params.push(city); }
      if (state !== undefined) { updates.push('state = ?'); params.push(state); }
      if (zip_code !== undefined) { updates.push('zip_code = ?'); params.push(zip_code); }
      if (profile_image !== undefined) { updates.push('profile_image = ?'); params.push(profile_image); }

      if (updates.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No fields to update'
        });
      }

      updates.push('updated_at = NOW()');
      params.push(userId);

      await connection.execute(
        `UPDATE users SET ${updates.join(', ')} WHERE user_id = ?`,
        params
      );

      // Get updated user data
      const [users] = await connection.execute(
        'SELECT user_id, first_name, last_name, email, phone_number, address, city, state, zip_code, profile_image FROM users WHERE user_id = ?',
        [userId]
      );

      if (users.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      const userData = users[0];
      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: {
          user_id: userData.user_id,
          first_name: userData.first_name,
          last_name: userData.last_name,
          email: userData.email,
          phone: userData.phone_number,
          address: userData.address,
          city: userData.city,
          state: userData.state,
          zip_code: userData.zip_code,
          profile_image: userData.profile_image
        }
      });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update profile',
        error: error.message
      });
    } finally {
      connection.release();
    }
  },

  // Search available cars with date range
  searchAvailableCars: async (req, res) => {
    try {
      let { location, pickupDate, dropoffDate, minPrice, maxPrice, seats } = req.query;
      
      console.log('Car search params:', { location, pickupDate, dropoffDate, minPrice, maxPrice, seats });
      
      // Extract state code if format is "XX - State Name"
      let stateCode = null;
      if (location && location.includes(' - ')) {
        stateCode = location.split(' - ')[0].trim();
        console.log('Extracted state code:', stateCode);
      }
      
      let query = `
        SELECT c.* 
        FROM cars c
        WHERE c.is_active = TRUE
      `;
      const params = [];

      // Filter by location (city, state code, or full location string)
      if (location) {
        if (stateCode) {
          // If we have a state code (e.g., "CA" from "CA - California"), search by state
          query += ` AND LOWER(c.state) = LOWER(?)`;
          params.push(stateCode);
        } else {
          // Otherwise search by city name or partial match
          query += ` AND (LOWER(c.city) = LOWER(?) OR LOWER(c.city) LIKE LOWER(?))`;
          params.push(location, `%${location}%`);
        }
      }

      // Filter by price range
      if (minPrice) {
        query += ` AND c.daily_rental_price >= ?`;
        params.push(Number(minPrice));
      }
      if (maxPrice) {
        query += ` AND c.daily_rental_price <= ?`;
        params.push(Number(maxPrice));
      }

      // Filter by seats
      if (seats) {
        query += ` AND c.seats >= ?`;
        params.push(Number(seats));
      }

      // Check availability for date range if dates provided
      if (pickupDate && dropoffDate) {
        query += ` AND c.car_id NOT IN (
          SELECT DISTINCT b.reference_id
          FROM bookings b
          WHERE b.booking_type = 'CAR'
            AND b.status IN ('CONFIRMED', 'PENDING')
            AND (
              (b.start_date <= ? AND b.end_date >= ?)
              OR (b.start_date <= ? AND b.end_date >= ?)
              OR (b.start_date >= ? AND b.end_date <= ?)
            )
        )`;
        params.push(dropoffDate, pickupDate, dropoffDate, dropoffDate, pickupDate, dropoffDate);
      }

      query += ` ORDER BY c.daily_rental_price ASC`;

      console.log('Executing query:', query);
      console.log('With params:', params);

      const [cars] = await mysqlPool.execute(query, params);
      
      console.log(`Found ${cars.length} cars`);
      
      res.json({
        success: true,
        data: cars,
        count: cars.length
      });
    } catch (error) {
      console.error('Search available cars error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to search cars',
        error: error.message
      });
    }
  },

  // Get booked dates for a specific item (car or hotel)
  getBookedDates: async (req, res) => {
    try {
      const { bookingType, referenceId } = req.params;
      
      const [bookings] = await mysqlPool.execute(
        `SELECT start_date, end_date 
         FROM bookings 
         WHERE booking_type = ? 
           AND reference_id = ? 
           AND status IN ('CONFIRMED', 'PENDING')
         ORDER BY start_date ASC`,
        [bookingType, referenceId]
      );
      
      res.json({
        success: true,
        data: bookings
      });
    } catch (error) {
      console.error('Get booked dates error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get booked dates',
        error: error.message
      });
    }
  }
};

module.exports = travelerController;
