PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('customer', 'admin')),
  phone TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('customer', 'admin')),
  createdAt TEXT NOT NULL,
  expiresAt TEXT NOT NULL,
  FOREIGN KEY (userId) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS destinations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  country TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Featured', 'Active', 'Hidden')),
  image TEXT
);

CREATE TABLE IF NOT EXISTS packages (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  destination TEXT NOT NULL,
  type TEXT NOT NULL,
  duration TEXT NOT NULL,
  guests INTEGER NOT NULL,
  rating REAL NOT NULL,
  price INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Active', 'In Review', 'Archived')),
  image TEXT,
  description TEXT NOT NULL,
  itinerary TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  packageId TEXT NOT NULL,
  travelers INTEGER NOT NULL,
  date TEXT NOT NULL,
  notes TEXT,
  couponCode TEXT,
  discountRate REAL NOT NULL DEFAULT 0,
  discountAmount INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('Pending', 'Confirmed', 'Completed', 'Cancelled')),
  paymentStatus TEXT NOT NULL CHECK (paymentStatus IN ('Unpaid', 'Partially Paid', 'Paid', 'Failed', 'Refunded')),
  subtotal INTEGER NOT NULL DEFAULT 0,
  gstRate REAL NOT NULL DEFAULT 5,
  gstAmount INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL,
  createdAt TEXT NOT NULL,
  FOREIGN KEY (packageId) REFERENCES packages(id)
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  bookingId TEXT NOT NULL,
  provider TEXT NOT NULL,
  method TEXT NOT NULL,
  transactionId TEXT,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Created', 'Pending', 'Paid', 'Failed', 'Refunded')),
  createdAt TEXT NOT NULL,
  FOREIGN KEY (bookingId) REFERENCES bookings(id)
);

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  bookingId TEXT NOT NULL,
  invoiceNumber TEXT NOT NULL UNIQUE,
  subtotal INTEGER NOT NULL,
  gstRate REAL NOT NULL,
  gstAmount INTEGER NOT NULL,
  grandTotal INTEGER NOT NULL,
  issuedAt TEXT NOT NULL,
  FOREIGN KEY (bookingId) REFERENCES bookings(id)
);

CREATE TABLE IF NOT EXISTS enquiries (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  destination TEXT NOT NULL,
  budget TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('New', 'Contacted', 'Resolved', 'Rejected')),
  createdAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS blogs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  excerpt TEXT NOT NULL,
  createdAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  packageId TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  message TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  createdAt TEXT NOT NULL,
  FOREIGN KEY (packageId) REFERENCES packages(id)
);

CREATE TABLE IF NOT EXISTS upload_files (
  id TEXT PRIMARY KEY,
  entityType TEXT NOT NULL CHECK (entityType IN ('package', 'destination')),
  entityId TEXT NOT NULL,
  originalName TEXT NOT NULL,
  storedPath TEXT NOT NULL,
  mimeType TEXT,
  size INTEGER NOT NULL DEFAULT 0,
  uploadedAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  channel TEXT NOT NULL CHECK (channel IN ('Email', 'SMS')),
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Queued', 'Sent', 'Failed')),
  createdAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);

INSERT OR IGNORE INTO users (id, name, email, password_hash, password_salt, role, phone) VALUES
  ('USR-1001', 'Aarav Sharma', 'customer@tourplannerindia.com', '77861d72fb729327b23041da7ff8dd02f15c5fb2afd448f5a41452dd67c881ac', 'customer-india-salt', 'customer', '+91 98765 11223'),
  ('ADM-1001', 'Admin Manager India', 'admin@tourplannerindia.com', '4afa91916007ecebdbab044fa0ad4a1ae025d4cb1c94716632f8898763911a51', 'admin-india-salt', 'admin', '+91 98765 99887');

INSERT OR IGNORE INTO destinations (id, name, country, description, status, image) VALUES
  ('DST-1001', 'Goa', 'India', 'Beaches, Portuguese heritage lanes, sunset cruises, seafood, and relaxed resort stays.', 'Featured', 'https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=900&q=80'),
  ('DST-1002', 'Kerala', 'India', 'Backwaters, houseboats, spice gardens, hill stations, beaches, and Ayurveda retreats.', 'Featured', 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=900&q=80'),
  ('DST-1003', 'Rajasthan', 'India', 'Palaces, forts, desert camps, heritage hotels, markets, and royal culture circuits.', 'Active', 'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=900&q=80'),
  ('DST-1004', 'Himachal Pradesh', 'India', 'Mountain towns, pine valleys, road trips, cafes, monasteries, and adventure trails.', 'Active', 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80'),
  ('DST-1005', 'Kashmir', 'India', 'Dal Lake, houseboats, gardens, snow views, meadows, and romantic mountain escapes.', 'Active', 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80'),
  ('DST-1006', 'Varanasi', 'India', 'Ganga aarti, old city walks, ghats, temples, food lanes, and spiritual heritage.', 'Active', 'https://images.unsplash.com/photo-1542051841857-5f90071e7989?auto=format&fit=crop&w=900&q=80');

INSERT OR IGNORE INTO packages (id, title, destination, type, duration, guests, rating, price, status, image, description, itinerary) VALUES
  (
    'PKG-1001',
    'Goa Beach Holiday',
    'Goa',
    'Beach',
    '5 Days',
    12,
    4.8,
    28000,
    'Active',
    'https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=900&q=80',
    'North and South Goa beaches, heritage lanes, resort stays, sunset cruise, and relaxed coastal dining.',
    '["Arrival in Goa, resort check-in, and beach evening","Old Goa churches, Fontainhas walk, and spice plantation visit","North Goa beaches, fort viewpoint, and sunset cruise","Leisure day for water sports, cafes, and shopping"]'
  ),
  (
    'PKG-1002',
    'Kerala Backwater Escape',
    'Kerala',
    'Family',
    '6 Days',
    10,
    4.9,
    36000,
    'Active',
    'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=900&q=80',
    'Munnar hills, Alleppey houseboat, spice gardens, coastal stays, and a soft-paced Kerala holiday.',
    '["Cochin arrival and heritage evening","Munnar tea gardens, viewpoints, and spice market","Houseboat cruise through Alleppey backwaters","Marari beach leisure and departure assistance"]'
  ),
  (
    'PKG-1003',
    'Rajasthan Royal Heritage',
    'Rajasthan',
    'Heritage',
    '8 Days',
    16,
    4.8,
    52000,
    'Active',
    'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=900&q=80',
    'Jaipur, Jodhpur, and Udaipur with forts, palaces, markets, lake views, and heritage stays.',
    '["Jaipur arrival, city palace, and bazaar walk","Amber Fort, stepwell, and traditional dinner","Jodhpur fort, blue city lanes, and desert-style evening","Udaipur lake cruise, palace visit, and departure support"]'
  ),
  (
    'PKG-1004',
    'Himachal Mountain Adventure',
    'Himachal Pradesh',
    'Mountain',
    '7 Days',
    14,
    4.7,
    43000,
    'Active',
    'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80',
    'Shimla, Manali, Solang Valley, cafes, pine forests, scenic drives, and optional adventure activities.',
    '["Chandigarh pickup and Shimla transfer","Kufri, Mall Road, and mountain viewpoints","Manali road trip through Kullu Valley","Solang Valley adventure day and local cafe evening"]'
  ),
  (
    'PKG-1005',
    'Kashmir Valley Retreat',
    'Kashmir',
    'Family',
    '6 Days',
    8,
    4.9,
    48000,
    'Active',
    'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80',
    'Srinagar houseboat stay, Mughal gardens, Gulmarg, Pahalgam, meadows, and peaceful mountain views.',
    '["Srinagar arrival, houseboat check-in, and shikara ride","Mughal gardens and old city food trail","Gulmarg day trip with gondola option","Pahalgam valley drive and riverside leisure"]'
  ),
  (
    'PKG-1006',
    'Varanasi Spiritual Trail',
    'Varanasi',
    'Heritage',
    '4 Days',
    10,
    4.8,
    24000,
    'Active',
    'https://images.unsplash.com/photo-1542051841857-5f90071e7989?auto=format&fit=crop&w=900&q=80',
    'Ganga aarti, sunrise boat ride, old city lanes, temple visits, Sarnath, and local food walks.',
    '["Evening Ganga aarti on the ghats","Sunrise boat ride and old city walk","Sarnath excursion and silk market visit","Temple trail, food tasting, and departure transfer"]'
  );

INSERT OR IGNORE INTO bookings (id, name, email, phone, packageId, travelers, date, notes, status, paymentStatus, subtotal, gstRate, gstAmount, total, createdAt) VALUES
  ('BK-1001', 'Ananya Mehta', 'ananya@example.in', '+91 98111 22334', 'PKG-1002', 2, '2026-08-18', 'Prefer a premium houseboat room if available.', 'Confirmed', 'Paid', 72000, 5, 3600, 75600, '2026-06-01'),
  ('BK-1002', 'Rohan Iyer', 'rohan@example.in', '+91 98222 44556', 'PKG-1004', 3, '2026-09-02', 'Vegetarian meals and one room with valley view preferred.', 'Pending', 'Unpaid', 129000, 5, 6450, 135450, '2026-06-02');

INSERT OR IGNORE INTO payments (id, bookingId, provider, method, transactionId, amount, status, createdAt) VALUES
  ('PAY-1001', 'BK-1001', 'Razorpay Demo', 'UPI', 'rzp_demo_1001', 75600, 'Paid', '2026-06-01'),
  ('PAY-1002', 'BK-1002', 'Razorpay Demo', 'UPI', NULL, 135450, 'Pending', '2026-06-02');

INSERT OR IGNORE INTO invoices (id, bookingId, invoiceNumber, subtotal, gstRate, gstAmount, grandTotal, issuedAt) VALUES
  ('INV-1001', 'BK-1001', 'TPI-2026-1001', 72000, 5, 3600, 75600, '2026-06-01'),
  ('INV-1002', 'BK-1002', 'TPI-2026-1002', 129000, 5, 6450, 135450, '2026-06-02');

INSERT OR IGNORE INTO enquiries (id, name, email, destination, budget, message, status, createdAt) VALUES
  ('ENQ-1001', 'Neha Kapoor', 'neha@example.in', 'North East India', 'INR 90,000', 'Looking for a 7-day family-friendly itinerary covering Meghalaya and Assam.', 'New', '2026-06-01');

INSERT OR IGNORE INTO blogs (id, title, category, excerpt, createdAt) VALUES
  ('BLOG-1001', 'How to choose the right India travel package', 'Travel Tips', 'Compare season, transport time, hotel category, inclusions, and local experiences before booking an India tour.', '2026-05-26'),
  ('BLOG-1002', 'Best Indian escapes for long weekends', 'Destinations', 'Goa, Jaipur, Rishikesh, Coorg, and Kerala make easy short breaks with strong travel connectivity.', '2026-05-28');

INSERT OR IGNORE INTO reviews (id, name, packageId, rating, message, status, createdAt) VALUES
  ('REV-1001', 'Priya Shah', 'PKG-1003', 5, 'The Rajasthan itinerary felt smooth, the heritage hotels were lovely, and the local guides were excellent.', 'Approved', '2026-05-30');

INSERT OR IGNORE INTO upload_files (id, entityType, entityId, originalName, storedPath, mimeType, size, uploadedAt) VALUES
  ('UPL-1001', 'package', 'PKG-1001', 'goa-package-unsplash.jpg', 'https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=900&q=80', 'image/jpeg', 0, '2026-06-01'),
  ('UPL-1002', 'destination', 'DST-1002', 'kerala-destination-unsplash.jpg', 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=900&q=80', 'image/jpeg', 0, '2026-06-01');

INSERT OR IGNORE INTO notifications (id, channel, recipient, subject, message, status, createdAt) VALUES
  ('NOT-1001', 'Email', 'ananya@example.in', 'Booking confirmed - BK-1001', 'Your Kerala Backwater Escape booking is confirmed. Invoice TPI-2026-1001 is ready.', 'Sent', '2026-06-01'),
  ('NOT-1002', 'SMS', '+91 98111 22334', 'Tour Planner India booking update', 'Booking BK-1001 is confirmed and payment is marked paid.', 'Sent', '2026-06-01');
