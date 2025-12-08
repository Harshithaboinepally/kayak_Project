-- Seed one hotel per location (major US cities)
-- Non-destructive: inserts only if hotel_id does not already exist
USE kayak_db;

-- 1) Cities (code -> city/state)
DROP TEMPORARY TABLE IF EXISTS tmp_cities;
CREATE TEMPORARY TABLE tmp_cities (
  code VARCHAR(10) PRIMARY KEY,
  city VARCHAR(100),
  state VARCHAR(2)
) ENGINE=Memory;

INSERT INTO tmp_cities (code, city, state) VALUES
  ('JFK','New York','NY'),
  ('EWR','Newark','NJ'),
  ('LAX','Los Angeles','CA'),
  ('SFO','San Francisco','CA'),
  ('SJC','San Jose','CA'),
  ('ORD','Chicago','IL'),
  ('SEA','Seattle','WA'),
  ('BOS','Boston','MA'),
  ('DEN','Denver','CO'),
  ('DFW','Dallas','TX'),
  ('ATL','Atlanta','GA'),
  ('PHX','Phoenix','AZ'),
  ('LAS','Las Vegas','NV'),
  ('MCO','Orlando','FL'),
  ('MIA','Miami','FL');

-- 2) Insert one hotel per city
INSERT INTO hotels (
  hotel_id, vendor_id, hotel_name, address, city, state, zip_code,
  star_rating, hotel_rating, total_rooms, available_rooms, room_type,
  price_per_night, amenities, is_active
)
SELECT
  CONCAT('HTL-', code) AS hotel_id,
  NULL AS vendor_id,
  CONCAT('Kayak Inn ', city) AS hotel_name,
  CONCAT(city, ' Central, ', state) AS address,
  city,
  state,
  '00000' AS zip_code,
  3 AS star_rating,
  ROUND(32 + MOD(CRC32(code), 21)) / 10.0 AS hotel_rating, -- 3.2 to 5.2 capped by display
  120 AS total_rooms,
  120 AS available_rooms,
  'Standard' AS room_type,
  ROUND(80 + MOD(CRC32(CONCAT(code,'-price')), 171), 2) AS price_per_night, -- 80..250
  NULL AS amenities,
  TRUE AS is_active
FROM tmp_cities c
WHERE NOT EXISTS (
  SELECT 1 FROM hotels h WHERE h.hotel_id = CONCAT('HTL-', c.code)
);

-- Note: Availability by date is enforced by bookings table; hotels start as generally available.
