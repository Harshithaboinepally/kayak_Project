const { mysqlPool } = require('../config/database');
const { getKafkaProducer } = require('../config/kafka');
const mongoose = require('mongoose');
const { HotelDetails } = require('../models/Hotel');
const { CarDetails } = require('../models/Car');

// Add Flight
const addFlight = async (req, res) => {
  const connection = await mysqlPool.getConnection();
  
  try {
    const {
      flight_id, airline_name, departure_airport, arrival_airport,
      departure_datetime, arrival_datetime, duration, flight_class,
      ticket_price, total_seats, available_seats
    } = req.body;

    // Validate required fields
    if (!flight_id || !airline_name || !departure_airport || !arrival_airport) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Normalize DATETIME and numeric fields
    const toMysqlDateTime = (val) => {
      const d = new Date(val);
      if (isNaN(d.getTime())) return null;
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const HH = String(d.getHours()).padStart(2, '0');
      const MM = String(d.getMinutes()).padStart(2, '0');
      const SS = String(d.getSeconds()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd} ${HH}:${MM}:${SS}`;
    };

// (moved updateHotel/updateFlight below getAllHotels)
    const depDT = toMysqlDateTime(departure_datetime);
    const arrDT = toMysqlDateTime(arrival_datetime);
    const durationInt = duration != null ? parseInt(duration, 10) : null;
    const priceNum = ticket_price != null ? Number(ticket_price) : null;
    const totalSeatsInt = total_seats != null ? parseInt(total_seats, 10) : null;
    const availableSeatsInt = available_seats != null ? parseInt(available_seats, 10) : null;

    if (!depDT || !arrDT) {
      return res.status(400).json({ message: 'Invalid date format for departure/arrival' });
    }

    await connection.execute(
      `
        INSERT INTO flights (
          flight_id, airline_name, departure_airport, arrival_airport,
          departure_datetime, arrival_datetime, duration, flight_class,
          ticket_price, total_seats, available_seats
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        flight_id, airline_name, departure_airport, arrival_airport,
        depDT, arrDT, durationInt, flight_class,
        priceNum, totalSeatsInt, availableSeatsInt
      ]
    );

    // Try to send Kafka message, but don't fail if Kafka is down
    try {
      const producer = getKafkaProducer();
      await producer.send({
        topic: 'flight-added',
        messages: [{ value: JSON.stringify({ flight_id, airline_name }) }]
      });
    } catch (kafkaError) {
      console.log('⚠️  Kafka not available, continuing without event publishing');
    }

    res.status(201).json({ 
      message: 'Flight added successfully',
      flight_id 
    });

  } catch (error) {
    console.error('Add flight error:', error);
    
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ 
        message: `Flight ID ${req.body.flight_id} already exists. Please use a different Flight ID.` 
      });
    }
    
    res.status(500).json({ 
      message: 'Failed to add flight',
      error: error.message 
    });
  } finally {
    connection.release();
  }
};

// Update Car
const updateCar = async (req, res) => {
  const connection = await mysqlPool.getConnection();
  try {
    const { id } = req.params;
    const {
      car_type, company_name, model, year,
      transmission_type, seats, daily_rental_price,
      availability_status, pickup_location, city, state
    } = req.body;

    const sql = `
      UPDATE cars SET
        car_type = ?,
        company_name = ?,
        model = ?,
        year = ?,
        transmission_type = ?,
        seats = ?,
        daily_rental_price = ?,
        availability_status = ?,
        pickup_location = ?,
        city = ?,
        state = ?
      WHERE car_id = ?
    `;

    await connection.execute(sql, [
      car_type,
      company_name,
      model,
      year || null,
      transmission_type || 'Automatic',
      seats || 5,
      daily_rental_price,
      availability_status || 'AVAILABLE',
      pickup_location || null,
      city || null,
      state || null,
      id,
    ]);

    return res.json({ success: true, message: 'Car updated successfully' });
  } catch (error) {
    console.error('Update car error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update car' });
  } finally {
    connection.release();
  }
};
// Get all flights
const getAllFlights = async (req, res) => {
  try {
    // Accept both camelCase and lowercase params
    const minPrice = req.query.minPrice || req.query.minprice;
    const maxPrice = req.query.maxPrice || req.query.maxprice;
    const sortBy = req.query.sortBy || req.query.sortby;
    
    const where = ['1=1'];
    const params = [];

    if (minPrice) { where.push('price >= ?'); params.push(Number(minPrice)); }
    if (maxPrice) { where.push('price <= ?'); params.push(Number(maxPrice)); }

    let order = 'ORDER BY created_at DESC';
    if (sortBy === 'price_asc') order = 'ORDER BY price ASC';
    if (sortBy === 'price_desc') order = 'ORDER BY price DESC';

    const sql = `SELECT * FROM flights WHERE ${where.join(' AND ')} ${order} LIMIT 100`;
    const [flights] = await mysqlPool.execute(sql, params);
    res.json({ success: true, data: flights });
  } catch (error) {
    console.error('Get flights error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch flights', error: error.message });
  }
};

// Add Hotel
const addHotel = async (req, res) => {
  const connection = await mysqlPool.getConnection();
  
  try {
    const {
      hotel_id, hotel_name, address, city, state, zip_code,
      star_rating, total_rooms, available_rooms, room_type,
      price_per_night, amenities
    } = req.body;

    if (!hotel_id || !hotel_name || !city) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Convert amenities array to JSON
    const amenitiesJson = Array.isArray(amenities) ? JSON.stringify(amenities) : JSON.stringify([amenities]);

    await connection.execute(
      `
        INSERT INTO hotels (
          hotel_id, hotel_name, address, city, state, zip_code,
          star_rating, total_rooms, available_rooms, room_type,
          price_per_night, amenities
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        hotel_id, hotel_name, address, city, state, zip_code,
        star_rating, total_rooms, available_rooms, room_type,
        price_per_night, amenitiesJson
      ]
    );

    res.status(201).json({ 
      message: 'Hotel added successfully',
      hotel_id 
    });

  } catch (error) {
    console.error('Add hotel error:', error);
    
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ 
        message: `Hotel ID ${req.body.hotel_id} already exists` 
      });
    }
    
    res.status(500).json({ 
      message: 'Failed to add hotel',
      error: error.message 
    });
  } finally {
    connection.release();
  }
};

// Get all hotels
const getAllHotels = async (req, res) => {
  try {
    // Accept both camelCase and lowercase params
    const minPrice = req.query.minPrice || req.query.minprice;
    const maxPrice = req.query.maxPrice || req.query.maxprice;
    const sortBy = req.query.sortBy || req.query.sortby;
    
    const where = ['1=1'];
    const params = [];

    if (minPrice) { where.push('price_per_night >= ?'); params.push(Number(minPrice)); }
    if (maxPrice) { where.push('price_per_night <= ?'); params.push(Number(maxPrice)); }

    let order = 'ORDER BY created_at DESC';
    if (sortBy === 'price_asc') order = 'ORDER BY price_per_night ASC';
    if (sortBy === 'price_desc') order = 'ORDER BY price_per_night DESC';

    const sql = `SELECT * FROM hotels WHERE ${where.join(' AND ')} ${order} LIMIT 100`;
    const [hotels] = await mysqlPool.execute(sql, params);
    
    const hotelsWithAmenities = hotels.map(h => ({
      ...h,
      amenities: typeof h.amenities === 'string' ? JSON.parse(h.amenities) : h.amenities
    }));
    
    res.json({ success: true, data: hotelsWithAmenities });
  } catch (error) {
    console.error('Get hotels error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch hotels', error: error.message });
  }
};

// Add Car
const addCar = async (req, res) => {
  const connection = await mysqlPool.getConnection();
  
  try {
    const {
      car_id, car_type, company_name, model, year,
      transmission_type, seats, daily_rental_price,
      availability_status, pickup_location, city, state
    } = req.body;

    if (!car_id || !car_type || !company_name || !model || !daily_rental_price) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    await connection.execute(
      `
        INSERT INTO cars (
          car_id, car_type, company_name, model, year,
          transmission_type, seats, daily_rental_price,
          availability_status, pickup_location, city, state
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        car_id, 
        car_type, 
        company_name, 
        model, 
        year || null,
        transmission_type || 'Automatic', 
        seats || 5, 
        daily_rental_price,
        availability_status || 'AVAILABLE', 
        pickup_location || null,
        city || null,
        state || null
      ]
    );

    res.status(201).json({ 
      message: 'Car added successfully',
      car_id 
    });

  } catch (error) {
    console.error('Add car error:', error);
    
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ 
        message: `Car ID ${req.body.car_id} already exists` 
      });
    }
    
    res.status(500).json({ 
      message: 'Failed to add car',
      error: error.message 
    });
  } finally {
    connection.release();
  }
};

// Get all cars
const getAllCars = async (req, res) => {
  try {
    const { minPrice, maxPrice, sortBy } = req.query;
    const where = ['is_active = TRUE'];
    const params = [];

    if (minPrice) { where.push('daily_rental_price >= ?'); params.push(Number(minPrice)); }
    if (maxPrice) { where.push('daily_rental_price <= ?'); params.push(Number(maxPrice)); }

    let order = 'ORDER BY created_at DESC';
    if (sortBy === 'price_asc') order = 'ORDER BY daily_rental_price ASC';
    if (sortBy === 'price_desc') order = 'ORDER BY daily_rental_price DESC';

    const sql = `SELECT * FROM cars WHERE ${where.join(' AND ')} ${order}`;
    const [cars] = await mysqlPool.execute(sql, params);
    res.json({ success: true, data: cars });
  } catch (error) {
    console.error('Get cars error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch cars' });
  }
};

// ================================
// Image management (MongoDB)
// ================================

const addHotelImage = async (req, res) => {
  try {
    const { id } = req.params; // hotel_id
    const { url, type, caption, is_primary } = req.body;
    if (!url) return res.status(400).json({ success: false, message: 'Image url required' });
    const update = { $push: { images: { url, type, caption, is_primary: !!is_primary } } };
    const doc = await HotelDetails.findOneAndUpdate({ hotel_id: id }, update, { new: true, upsert: true });
    return res.json({ success: true, message: 'Image added', data: doc.images });
  } catch (err) {
    console.error('addHotelImage error:', err);
    return res.status(500).json({ success: false, message: 'Failed to add image' });
  }
};

const updateHotelImage = async (req, res) => {
  try {
    const { id, imageId } = req.params;
    const { url, type, caption, is_primary } = req.body;
    const result = await HotelDetails.updateOne(
      { hotel_id: id, 'images._id': new mongoose.Types.ObjectId(imageId) },
      {
        $set: {
          'images.$.url': url,
          'images.$.type': type,
          'images.$.caption': caption,
          'images.$.is_primary': !!is_primary,
        }
      }
    );
    return res.json({ success: true, message: 'Image updated', data: result });
  } catch (err) {
    console.error('updateHotelImage error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update image' });
  }
};

const deleteHotelImage = async (req, res) => {
  try {
    const { id, imageId } = req.params;
    const result = await HotelDetails.updateOne(
      { hotel_id: id },
      { $pull: { images: { _id: new mongoose.Types.ObjectId(imageId) } } }
    );
    return res.json({ success: true, message: 'Image removed', data: result });
  } catch (err) {
    console.error('deleteHotelImage error:', err);
    return res.status(500).json({ success: false, message: 'Failed to remove image' });
  }
};

const addCarImage = async (req, res) => {
  try {
    const { id } = req.params; // car_id
    const { url, type, caption } = req.body;
    if (!url) return res.status(400).json({ success: false, message: 'Image url required' });
    const update = { $push: { images: { url, type, caption } } };
    const doc = await CarDetails.findOneAndUpdate({ car_id: id }, update, { new: true, upsert: true });
    return res.json({ success: true, message: 'Image added', data: doc.images });
  } catch (err) {
    console.error('addCarImage error:', err);
    return res.status(500).json({ success: false, message: 'Failed to add image' });
  }
};

const updateCarImage = async (req, res) => {
  try {
    const { id, imageId } = req.params;
    const { url, type, caption } = req.body;
    const result = await CarDetails.updateOne(
      { car_id: id, 'images._id': new mongoose.Types.ObjectId(imageId) },
      {
        $set: {
          'images.$.url': url,
          'images.$.type': type,
          'images.$.caption': caption,
        }
      }
    );
    return res.json({ success: true, message: 'Image updated', data: result });
  } catch (err) {
    console.error('updateCarImage error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update image' });
  }
};

const deleteCarImage = async (req, res) => {
  try {
    const { id, imageId } = req.params;
    const result = await CarDetails.updateOne(
      { car_id: id },
      { $pull: { images: { _id: new mongoose.Types.ObjectId(imageId) } } }
    );
    return res.json({ success: true, message: 'Image removed', data: result });
  } catch (err) {
    console.error('deleteCarImage error:', err);
    return res.status(500).json({ success: false, message: 'Failed to remove image' });
  }
};

const getHotelImages = async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await HotelDetails.findOne({ hotel_id: id }, { images: 1, _id: 0 });
    return res.json({ success: true, data: doc?.images || [] });
  } catch (err) {
    console.error('getHotelImages error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch images' });
  }
};

const getCarImages = async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await CarDetails.findOne({ car_id: id }, { images: 1, _id: 0 });
    return res.json({ success: true, data: doc?.images || [] });
  } catch (err) {
    console.error('getCarImages error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch images' });
  }
};

// Update Hotel
const updateHotel = async (req, res) => {
  const connection = await mysqlPool.getConnection();
  try {
    const { id } = req.params;
    const {
      hotel_name, address, city, state, zip_code,
      star_rating, total_rooms, available_rooms,
      room_type, price_per_night, amenities
    } = req.body;

    const sql = `
      UPDATE hotels SET
        hotel_name = ?,
        address = ?,
        city = ?,
        state = ?,
        zip_code = ?,
        star_rating = ?,
        total_rooms = ?,
        available_rooms = ?,
        room_type = ?,
        price_per_night = ?,
        amenities = ?
      WHERE hotel_id = ?
    `;

    await connection.execute(sql, [
      hotel_name,
      address,
      city,
      state,
      zip_code,
      star_rating || null,
      total_rooms || null,
      available_rooms || null,
      room_type,
      price_per_night,
      Array.isArray(amenities) ? JSON.stringify(amenities) : amenities || null,
      id,
    ]);

    return res.json({ success: true, message: 'Hotel updated successfully' });
  } catch (error) {
    console.error('Update hotel error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update hotel' });
  } finally {
    connection.release();
  }
};

// Update Flight
const updateFlight = async (req, res) => {
  const connection = await mysqlPool.getConnection();
  try {
    const { id } = req.params;
    const {
      airline_name, departure_airport, arrival_airport,
      departure_datetime, arrival_datetime, duration,
      flight_class, ticket_price, total_seats, available_seats
    } = req.body;

    const sql = `
      UPDATE flights SET
        airline_name = ?,
        departure_airport = ?,
        arrival_airport = ?,
        departure_datetime = ?,
        arrival_datetime = ?,
        duration = ?,
        flight_class = ?,
        ticket_price = ?,
        total_seats = ?,
        available_seats = ?
      WHERE flight_id = ?
    `;

    await connection.execute(sql, [
      airline_name,
      departure_airport,
      arrival_airport,
      departure_datetime || null,
      arrival_datetime || null,
      duration || null,
      flight_class,
      ticket_price,
      total_seats || null,
      available_seats || null,
      id,
    ]);

    return res.json({ success: true, message: 'Flight updated successfully' });
  } catch (error) {
    console.error('Update flight error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update flight' });
  } finally {
    connection.release();
  }
};

// Delete Flight
const deleteFlight = async (req, res) => {
  const connection = await mysqlPool.getConnection();
  try {
    const { id } = req.params;
    
    await connection.execute(
      'UPDATE flights SET is_active = FALSE WHERE flight_id = ?',
      [id]
    );
    
    res.json({ success: true, message: 'Flight deleted successfully' });
  } catch (error) {
    console.error('Delete flight error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete flight', error: error.message });
  } finally {
    connection.release();
  }
};

// Delete Hotel
const deleteHotel = async (req, res) => {
  const connection = await mysqlPool.getConnection();
  try {
    const { id } = req.params;
    
    await connection.execute(
      'UPDATE hotels SET is_active = FALSE WHERE hotel_id = ?',
      [id]
    );
    
    res.json({ success: true, message: 'Hotel deleted successfully' });
  } catch (error) {
    console.error('Delete hotel error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete hotel', error: error.message });
  } finally {
    connection.release();
  }
};

// Delete Car
const deleteCar = async (req, res) => {
  const connection = await mysqlPool.getConnection();
  try {
    const { id } = req.params;
    
    await connection.execute(
      'UPDATE cars SET is_active = FALSE WHERE car_id = ?',
      [id]
    );
    
    res.json({ success: true, message: 'Car deleted successfully' });
  } catch (error) {
    console.error('Delete car error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete car', error: error.message });
  } finally {
    connection.release();
  }
};

module.exports = {
  addFlight,
  getAllFlights,
  deleteFlight,
  addHotel,
  getAllHotels,
  deleteHotel,
  addCar,
  getAllCars,
  deleteCar,
  updateCar,
  updateHotel,
  updateFlight,
  addHotelImage,
  updateHotelImage,
  deleteHotelImage,
  getHotelImages,
  addCarImage,
  updateCarImage,
  deleteCarImage,
  getCarImages,
};
