-- ============================================
-- SAMPLE DATA FOR KAYAK TRAVEL PLATFORM
-- 10 Flights, 10 Hotels, 10 Cars
-- ============================================

USE kayak_db;

-- ============================================
-- SAMPLE FLIGHTS
-- ============================================
INSERT INTO flights (
  flight_id, airline_name, departure_airport, arrival_airport,
  departure_datetime, arrival_datetime, duration, flight_class,
  ticket_price, total_seats, available_seats
) VALUES
('AA101', 'American Airlines', 'JFK', 'LAX', '2024-12-15 08:00:00', '2024-12-15 11:30:00', 330, 'Economy', 299.99, 180, 45),
('DL202', 'Delta Airlines', 'SFO', 'ORD', '2024-12-16 09:15:00', '2024-12-16 15:45:00', 270, 'Business', 899.99, 150, 12),
('UA303', 'United Airlines', 'LAX', 'MIA', '2024-12-17 10:30:00', '2024-12-17 18:15:00', 345, 'Economy', 349.99, 200, 78),
('SW404', 'Southwest Airlines', 'DEN', 'ATL', '2024-12-18 07:00:00', '2024-12-18 12:30:00', 210, 'Economy', 199.99, 175, 92),
('JB505', 'JetBlue', 'BOS', 'SEA', '2024-12-19 11:00:00', '2024-12-19 14:30:00', 360, 'Premium Economy', 449.99, 160, 34),
('AA606', 'American Airlines', 'ORD', 'SFO', '2024-12-20 13:45:00', '2024-12-20 16:15:00', 270, 'First', 1299.99, 140, 8),
('DL707', 'Delta Airlines', 'ATL', 'LAX', '2024-12-21 06:30:00', '2024-12-21 09:00:00', 300, 'Economy', 279.99, 190, 56),
('UA808', 'United Airlines', 'MIA', 'JFK', '2024-12-22 15:00:00', '2024-12-22 18:00:00', 180, 'Business', 799.99, 155, 18),
('SW909', 'Southwest Airlines', 'LAS', 'DEN', '2024-12-23 08:30:00', '2024-12-23 10:45:00', 135, 'Economy', 149.99, 170, 103),
('JB1010', 'JetBlue', 'SEA', 'BOS', '2024-12-24 16:00:00', '2024-12-24 23:45:00', 345, 'Economy', 399.99, 165, 67)
ON DUPLICATE KEY UPDATE airline_name = VALUES(airline_name);

-- ============================================
-- SAMPLE HOTELS
-- ============================================
INSERT INTO hotels (
  hotel_id, hotel_name, address, city, state, zip_code,
  star_rating, total_rooms, available_rooms, room_type,
  price_per_night, amenities
) VALUES
('HTL-001', 'Grand Plaza Hotel', '123 Market Street', 'San Francisco', 'CA', '94102', 5, 250, 45, 'Deluxe Suite', 399.99, '["WiFi","Breakfast","Pool","Spa","Gym","Parking"]'),
('HTL-002', 'Sunset Beach Resort', '456 Ocean Drive', 'Miami', 'FL', '33139', 4, 180, 32, 'Ocean View', 289.99, '["WiFi","Beach Access","Pool","Restaurant","Bar"]'),
('HTL-003', 'Downtown Business Inn', '789 Broadway', 'New York', 'NY', '10003', 3, 120, 28, 'Standard', 199.99, '["WiFi","Breakfast","Business Center"]'),
('HTL-004', 'Mountain View Lodge', '321 Alpine Road', 'Denver', 'CO', '80202', 4, 95, 18, 'Mountain Suite', 249.99, '["WiFi","Fireplace","Ski Storage","Restaurant"]'),
('HTL-005', 'Lakeside Retreat', '654 Lake Shore Drive', 'Chicago', 'IL', '60611', 5, 300, 67, 'Luxury King', 449.99, '["WiFi","Lake View","Spa","Fine Dining","Concierge"]'),
('HTL-006', 'Airport Express Hotel', '987 Terminal Blvd', 'Los Angeles', 'CA', '90045', 3, 150, 89, 'Standard Queen', 149.99, '["WiFi","Shuttle","Breakfast"]'),
('HTL-007', 'Historic Downtown Hotel', '147 Main Street', 'Boston', 'MA', '02108', 4, 85, 12, 'Historic Suite', 329.99, '["WiFi","Historic Charm","Restaurant","Bar"]'),
('HTL-008', 'Tech Hub Suites', '258 Innovation Way', 'Seattle', 'WA', '98101', 4, 200, 54, 'Tech Suite', 279.99, '["WiFi","Workspace","Gym","Coffee Bar"]'),
('HTL-009', 'Desert Oasis Resort', '369 Cactus Lane', 'Phoenix', 'AZ', '85001', 5, 175, 23, 'Resort Villa', 359.99, '["WiFi","Pool","Golf","Spa","Tennis"]'),
('HTL-010', 'Riverside Inn', '741 River Road', 'Portland', 'OR', '97201', 3, 110, 41, 'River View', 179.99, '["WiFi","River Access","Breakfast","Bike Rental"]')
ON DUPLICATE KEY UPDATE hotel_name = VALUES(hotel_name);

-- ============================================
-- SAMPLE CARS
-- ============================================
INSERT INTO cars (
  car_id, car_type, company_name, model, year,
  transmission_type, seats, daily_rental_price,
  availability_status, city, state
) VALUES
('CAR-001', 'Economy', 'Hertz', 'Toyota Corolla', 2024, 'Automatic', 5, 45.99, 'AVAILABLE', 'San Francisco', 'CA'),
('CAR-002', 'SUV', 'Enterprise', 'Ford Explorer', 2023, 'Automatic', 7, 89.99, 'AVAILABLE', 'Los Angeles', 'CA'),
('CAR-003', 'Luxury', 'Avis', 'BMW 5 Series', 2024, 'Automatic', 5, 149.99, 'AVAILABLE', 'Miami', 'FL'),
('CAR-004', 'Compact', 'Budget', 'Honda Civic', 2023, 'Automatic', 5, 39.99, 'AVAILABLE', 'New York', 'NY'),
('CAR-005', 'Full-size', 'Hertz', 'Chevrolet Malibu', 2024, 'Automatic', 5, 65.99, 'AVAILABLE', 'Chicago', 'IL'),
('CAR-006', 'Minivan', 'Enterprise', 'Chrysler Pacifica', 2023, 'Automatic', 8, 95.99, 'AVAILABLE', 'Denver', 'CO'),
('CAR-007', 'SUV', 'Avis', 'Jeep Grand Cherokee', 2024, 'Automatic', 5, 99.99, 'AVAILABLE', 'Seattle', 'WA'),
('CAR-008', 'Economy', 'Budget', 'Nissan Versa', 2023, 'Automatic', 5, 42.99, 'AVAILABLE', 'Boston', 'MA'),
('CAR-009', 'Luxury', 'Hertz', 'Mercedes-Benz E-Class', 2024, 'Automatic', 5, 179.99, 'AVAILABLE', 'Phoenix', 'AZ'),
('CAR-010', 'Midsize', 'Enterprise', 'Toyota Camry', 2024, 'Automatic', 5, 59.99, 'AVAILABLE', 'Portland', 'OR')
ON DUPLICATE KEY UPDATE car_type = VALUES(car_type);

-- ============================================
-- VERIFY DATA
-- ============================================
SELECT 'Flights inserted:' as Status, COUNT(*) as Count FROM flights;
SELECT 'Hotels inserted:' as Status, COUNT(*) as Count FROM hotels;
SELECT 'Cars inserted:' as Status, COUNT(*) as Count FROM cars;
