-- Seed flights for all-to-all routes between 2025-12-08 and 2025-12-20 (non-destructive)
USE kayak_db;

DROP TEMPORARY TABLE IF EXISTS tmp_airports_a;
DROP TEMPORARY TABLE IF EXISTS tmp_airports_b;
CREATE TEMPORARY TABLE tmp_airports_a (
  code VARCHAR(10) PRIMARY KEY,
  city VARCHAR(100)
) ENGINE=Memory;
CREATE TEMPORARY TABLE tmp_airports_b (
  code VARCHAR(10) PRIMARY KEY,
  city VARCHAR(100)
) ENGINE=Memory;

INSERT INTO tmp_airports_a (code, city) VALUES
  ('JFK','New York'),
  ('EWR','Newark'),
  ('LAX','Los Angeles'),
  ('SFO','San Francisco'),
  ('SJC','San Jose'),
  ('ORD','Chicago'),
  ('SEA','Seattle'),
  ('BOS','Boston'),
  ('DEN','Denver'),
  ('DFW','Dallas'),
  ('ATL','Atlanta'),
  ('PHX','Phoenix'),
  ('LAS','Las Vegas'),
  ('MCO','Orlando'),
  ('MIA','Miami');

INSERT INTO tmp_airports_b (code, city)
SELECT code, city FROM tmp_airports_a;

-- 2) Date series CTE for 2025-12-08 .. 2025-12-20
-- Create a temporary dates table (13 days: 2025-12-08 .. 2025-12-20)
DROP TEMPORARY TABLE IF EXISTS tmp_dates;
CREATE TEMPORARY TABLE tmp_dates (
  d DATE PRIMARY KEY
) ENGINE=Memory;

INSERT INTO tmp_dates (d)
SELECT DATE('2025-12-08') + INTERVAL n DAY
FROM (
  SELECT 0 AS n UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL
  SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9 UNION ALL
  SELECT 10 UNION ALL SELECT 11 UNION ALL SELECT 12
) AS nums;

-- 3) Materialize routes and durations to avoid reopen issues
DROP TEMPORARY TABLE IF EXISTS tmp_routes;
CREATE TEMPORARY TABLE tmp_routes (
  orig VARCHAR(10),
  dest VARCHAR(10),
  PRIMARY KEY(orig, dest)
) ENGINE=Memory;

INSERT INTO tmp_routes(orig, dest)
SELECT a.code, b.code
FROM tmp_airports_a a
JOIN tmp_airports_b b ON b.code <> a.code;

INSERT INTO flights (
  flight_id, vendor_id, airline_name,
  departure_airport, arrival_airport,
  departure_datetime, arrival_datetime,
  duration, flight_class, ticket_price,
  total_seats, available_seats, flight_rating, is_active
)
SELECT
  -- Deterministic flight number seed from CRC32
  CONCAT(
    CASE MOD(CRC32(CONCAT(orig, dest, d)), 5)
      WHEN 0 THEN 'DL'
      WHEN 1 THEN 'UA'
      WHEN 2 THEN 'AA'
      WHEN 3 THEN 'WN'
      ELSE 'B6'
    END,
    '-', orig, '-', dest, '-', DATE_FORMAT(d, '%Y%m%d'), '-', LPAD(MOD(CRC32(CONCAT(orig, dest, d, 'id')), 900)+100, 3, '0')
  ) AS flight_id,
  NULL AS vendor_id,
  CASE MOD(CRC32(CONCAT(orig, dest, d)), 5)
    WHEN 0 THEN 'Delta Airlines'
    WHEN 1 THEN 'United Airlines'
    WHEN 2 THEN 'American Airlines'
    WHEN 3 THEN 'Southwest Airlines'
    ELSE 'JetBlue'
  END AS airline_name,
  orig AS departure_airport,
  dest AS arrival_airport,
  -- Deterministic departure time 06:00..20:30 based on hash
  TIMESTAMP(d, MAKETIME(6 + MOD(FLOOR(CRC32(CONCAT(orig, dest, d))/7), 15), CASE WHEN MOD(CRC32(CONCAT(orig, d)),2)=0 THEN 0 ELSE 30 END, 0)) AS departure_datetime,
  TIMESTAMPADD(MINUTE,
    CASE MOD(CRC32(CONCAT(orig, dest, d, 'dur')), 9)
      WHEN 0 THEN 60 WHEN 1 THEN 90 WHEN 2 THEN 120 WHEN 3 THEN 150 WHEN 4 THEN 180 WHEN 5 THEN 210 WHEN 6 THEN 240 WHEN 7 THEN 300 ELSE 360
    END,
    TIMESTAMP(d, MAKETIME(6 + MOD(FLOOR(CRC32(CONCAT(orig, dest, d))/7), 15), CASE WHEN MOD(CRC32(CONCAT(orig, d)),2)=0 THEN 0 ELSE 30 END, 0))
  ) AS arrival_datetime,
  CASE MOD(CRC32(CONCAT(orig, dest, d, 'dur')), 9)
    WHEN 0 THEN 60 WHEN 1 THEN 90 WHEN 2 THEN 120 WHEN 3 THEN 150 WHEN 4 THEN 180 WHEN 5 THEN 210 WHEN 6 THEN 240 WHEN 7 THEN 300 ELSE 360
  END AS duration,
  'Economy' AS flight_class,
  ROUND(80 + MOD(CRC32(CONCAT(orig, dest, d, 'p')), 421), 2) AS ticket_price,
  180 AS total_seats,
  180 AS available_seats,
  ROUND(25 + MOD(CRC32(CONCAT(orig, dest, d, 'r')), 26)) / 10.0 AS flight_rating,
  TRUE AS is_active
FROM tmp_routes r
JOIN tmp_dates dt ON 1=1
AND NOT EXISTS (
  SELECT 1 FROM flights f
  WHERE f.departure_airport = r.orig
    AND f.arrival_airport = r.dest
    AND DATE(f.departure_datetime) = dt.d
);

-- Notes:
-- * Script is idempotent-ish: it skips inserting if there's already a flight for a given route/date (any time).
-- * Flight IDs are randomly generated and under 50 chars.
-- * Vendors must exist (created by init-db.sql). If missing, re-run vendor seed section.
