import { createServer } from "node:http";
import { connect as connectTcp } from "node:net";
import { connect as connectTls } from "node:tls";
import { once } from "node:events";
import { DatabaseSync } from "node:sqlite";
import { createHash, pbkdf2Sync, randomBytes, randomUUID, timingSafeEqual, createHmac } from "node:crypto";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const ROOT_DIR = resolve(__dirname, "..");
const DATA_DIR = join(ROOT_DIR, "data");
const DB_PATH = process.env.DB_PATH ? resolve(process.env.DB_PATH) : join(DATA_DIR, "tour_planner_india_node.db");
const SQL_PATH = join(ROOT_DIR, "database", "tour_planner_india.sql");
const UPLOAD_DIR = join(ROOT_DIR, "uploads");
const FRONTEND_DIST = join(ROOT_DIR, "frontend", "dist");
const LEGACY_INDEX = join(ROOT_DIR, "index.html");

function loadEnvFile() {
  const envPath = join(ROOT_DIR, ".env");
  if (!existsSync(envPath)) return;
  const lines = readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const [key, ...valueParts] = trimmed.split("=");
    const value = valueParts.join("=").trim().replace(/^['"]|['"]$/g, "");
    if (!(key in process.env)) process.env[key] = value;
  }
}

loadEnvFile();

const HOST = process.env.HOST || "127.0.0.1";
const PORT = Number(process.env.PORT || 5000);
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "*";
const SESSION_HOURS = 8;
const GST_RATE = 5;
const PARTIAL_PAYMENT_STATUS = "Partially Paid";
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[\d\s-]{8,18}$/;
const CONTACT_EMAIL = "mananarora0010@gmail.com";
const CONTACT_PHONE = "8923997966";

const RAZORPAY_KEY_ID = (process.env.RAZORPAY_KEY_ID || "").trim();
const RAZORPAY_KEY_SECRET = (process.env.RAZORPAY_KEY_SECRET || "").trim();
const RAZORPAY_WEBHOOK_SECRET = (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim();
const MERCHANT_UPI_ID = (process.env.MERCHANT_UPI_ID || "mananarora661@okaxis").trim();
const MERCHANT_UPI_NAME = (process.env.MERCHANT_UPI_NAME || "Manan Arora").trim();
const BOOKING_ACCESS_SECRET = (process.env.BOOKING_ACCESS_SECRET || RAZORPAY_KEY_SECRET || "tour-planner-india-local-booking-access").trim();
const ALLOW_DEMO_PAYMENT_ACCESS = String(process.env.ALLOW_DEMO_PAYMENT_ACCESS || "true").toLowerCase() !== "false";
const SMTP_HOST = (process.env.SMTP_HOST || "").trim();
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_USER = (process.env.SMTP_USER || "").trim();
const SMTP_PASSWORD = (process.env.SMTP_PASSWORD || "").trim();
const SMTP_FROM = (process.env.SMTP_FROM || SMTP_USER).trim();
const SMTP_TLS = String(process.env.SMTP_TLS || "true").toLowerCase() !== "false";
const TWILIO_ACCOUNT_SID = (process.env.TWILIO_ACCOUNT_SID || "").trim();
const TWILIO_AUTH_TOKEN = (process.env.TWILIO_AUTH_TOKEN || "").trim();
const TWILIO_FROM = (process.env.TWILIO_FROM || "").trim();

const TABLES = {
  users: ["id", "name", "email", "password_hash", "password_salt", "role", "phone"],
  sessions: ["token", "userId", "role", "createdAt", "expiresAt"],
  destinations: ["id", "name", "country", "description", "status", "image"],
  packages: ["id", "title", "destination", "type", "duration", "guests", "rating", "price", "status", "image", "description", "itinerary"],
  bookings: ["id", "name", "email", "phone", "packageId", "travelers", "date", "notes", "couponCode", "discountRate", "discountAmount", "status", "paymentStatus", "subtotal", "gstRate", "gstAmount", "total", "createdAt"],
  payments: ["id", "bookingId", "provider", "method", "transactionId", "amount", "status", "createdAt"],
  invoices: ["id", "bookingId", "invoiceNumber", "subtotal", "gstRate", "gstAmount", "grandTotal", "issuedAt"],
  enquiries: ["id", "name", "email", "destination", "budget", "message", "status", "createdAt"],
  blogs: ["id", "title", "category", "excerpt", "createdAt"],
  reviews: ["id", "name", "packageId", "rating", "message", "status", "createdAt"],
  upload_files: ["id", "entityType", "entityId", "originalName", "storedPath", "mimeType", "size", "uploadedAt"],
  notifications: ["id", "channel", "recipient", "subject", "message", "status", "createdAt"],
  app_settings: ["key", "value", "updatedAt"]
};

const STATE_TABLES = [
  "users",
  "destinations",
  "packages",
  "bookings",
  "enquiries",
  "blogs",
  "reviews",
  "payments",
  "invoices",
  "upload_files",
  "notifications"
];

const CHILD_TABLES_FIRST = [
  "sessions",
  "app_settings",
  "notifications",
  "upload_files",
  "invoices",
  "payments",
  "reviews",
  "enquiries",
  "bookings",
  "blogs",
  "packages",
  "destinations",
  "users"
];

const PUBLIC_USER_COLUMNS = ["id", "name", "email", "role", "phone"];
const RATE_BUCKETS = new Map();

function openDb() {
  mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA foreign_keys = ON");
  return db;
}

function initializeDatabase() {
  mkdirSync(DATA_DIR, { recursive: true });
  const db = openDb();
  try {
    db.exec(readFileSync(SQL_PATH, "utf8"));
    migrateSchema(db);
  } finally {
    db.close();
  }
}

function migrateSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);
  const ensureColumn = (table, column, definition) => {
    const columns = db.prepare(`PRAGMA table_info(${table})`).all().map((item) => item.name);
    if (!columns.includes(column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${definition}`);
  };
  const bookingSchema = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'bookings'").get()?.sql || "";
  if (bookingSchema && !bookingSchema.includes("'Partially Paid'")) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      CREATE TABLE bookings_new (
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
      INSERT INTO bookings_new (id, name, email, phone, packageId, travelers, date, notes, couponCode, discountRate, discountAmount, status, paymentStatus, subtotal, gstRate, gstAmount, total, createdAt)
        SELECT id, name, email, phone, packageId, travelers, date, notes, NULL, 0, 0, status, CASE WHEN paymentStatus = 'Half Paid' THEN 'Partially Paid' ELSE paymentStatus END, subtotal, gstRate, gstAmount, total, createdAt FROM bookings;
      DROP TABLE bookings;
      ALTER TABLE bookings_new RENAME TO bookings;
      PRAGMA foreign_keys = ON;
    `);
  }
  ensureColumn("bookings", "couponCode", "couponCode TEXT");
  ensureColumn("bookings", "discountRate", "discountRate REAL NOT NULL DEFAULT 0");
  ensureColumn("bookings", "discountAmount", "discountAmount INTEGER NOT NULL DEFAULT 0");
}

function resetDatabase() {
  const db = openDb();
  try {
    for (const table of CHILD_TABLES_FIRST) db.prepare(`DELETE FROM ${table}`).run();
    db.exec(readFileSync(SQL_PATH, "utf8"));
  } finally {
    db.close();
  }
}

function nowIso() {
  return new Date().toISOString();
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function hashPassword(password, salt) {
  return pbkdf2Sync(password, salt, 120000, 32, "sha256").toString("hex");
}

function createPasswordRecord(password) {
  const salt = randomBytes(16).toString("hex");
  return { password_hash: hashPassword(password, salt), password_salt: salt };
}

function verifyPassword(password, passwordHash, salt) {
  const actual = Buffer.from(hashPassword(password, salt), "hex");
  const expected = Buffer.from(passwordHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function bookingAccessToken(booking) {
  return createHmac("sha256", BOOKING_ACCESS_SECRET)
    .update(`${booking.id}|${booking.email}|${booking.createdAt}`)
    .digest("base64url");
}

function secureEqualText(left, right) {
  const leftBuffer = Buffer.from(String(left || ""));
  const rightBuffer = Buffer.from(String(right || ""));
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function makeId(db, table, prefix) {
  const rows = db.prepare(`SELECT id FROM ${table}`).all();
  let next = 1001;
  for (const row of rows) {
    const value = Number(String(row.id).split("-")[1]);
    if (Number.isFinite(value)) next = Math.max(next, value + 1);
  }
  return `${prefix}-${next}`;
}

function makeInvoiceNumber(db) {
  const rows = db.prepare("SELECT invoiceNumber FROM invoices").all();
  let next = 1001;
  for (const row of rows) {
    const value = Number(String(row.invoiceNumber).split("-").at(-1));
    if (Number.isFinite(value)) next = Math.max(next, value + 1);
  }
  return `TPI-${new Date().getFullYear()}-${next}`;
}

function rowToDict(table, row) {
  if (!row) return null;
  const item = { ...row };
  if (table === "users") {
    return Object.fromEntries(PUBLIC_USER_COLUMNS.map((key) => [key, item[key]]));
  }
  if (table === "packages") {
    try {
      item.itinerary = JSON.parse(item.itinerary || "[]");
    } catch {
      item.itinerary = [];
    }
  }
  return item;
}

function tableRows(db, table, orderBy = "id") {
  return db.prepare(`SELECT * FROM ${table} ORDER BY ${orderBy}`).all().map((row) => rowToDict(table, row));
}

function readState() {
  initializeDatabase();
  const db = openDb();
  try {
    const state = {};
    for (const table of STATE_TABLES) state[table] = tableRows(db, table);
    return state;
  } finally {
    db.close();
  }
}

function requireFields(payload, fields) {
  const missing = fields.filter((field) => !String(payload?.[field] ?? "").trim());
  if (missing.length) throw Object.assign(new Error(`Missing required field(s): ${missing.join(", ")}`), { status: 400 });
}

function validateEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(normalized)) throw Object.assign(new Error("Enter a valid email address."), { status: 400 });
  return normalized;
}

function validatePhone(phone) {
  const normalized = String(phone || "").trim();
  if (!PHONE_RE.test(normalized)) throw Object.assign(new Error("Enter a valid Indian phone number."), { status: 400 });
  return normalized;
}

function positiveInt(value, label, min = 1, max = Number.MAX_SAFE_INTEGER) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw Object.assign(new Error(`${label} must be between ${min} and ${max}.`), { status: 400 });
  }
  return number;
}

function validateTravelDate(value) {
  const date = String(value || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw Object.assign(new Error("Travel date must use YYYY-MM-DD format."), { status: 400 });
  if (date < today()) throw Object.assign(new Error("Travel date cannot be in the past."), { status: 400 });
  return date;
}

function normalizeGuestCoupon(payload = {}) {
  const couponCode = String(payload.couponCode || "").trim().toUpperCase();
  const embeddedDiscount = Number(couponCode.match(/^TPI-GUEST-([2-5])-[A-Z0-9]{4,10}$/)?.[1] || 0);
  const discountRate = embeddedDiscount || Number(payload.discountRate || 0);
  if (!couponCode && !discountRate) return { couponCode: "", discountRate: 0 };
  if (!/^TPI-GUEST-([2-5]-)?[A-Z0-9]{4,10}$/.test(couponCode)) throw Object.assign(new Error("Invalid guest invite coupon."), { status: 400 });
  if (!Number.isFinite(discountRate) || discountRate < 2 || discountRate > 5) throw Object.assign(new Error("Guest invite coupon discount must be between 2% and 5%."), { status: 400 });
  return { couponCode, discountRate: Math.round(discountRate * 100) / 100 };
}

function getRequestUser(req) {
  const authorization = req.headers.authorization || "";
  if (!authorization.startsWith("Bearer ")) return null;
  const token = authorization.replace("Bearer ", "").trim();
  const db = openDb();
  try {
    const row = db
      .prepare(
        `SELECT users.id, users.name, users.email, users.role, users.phone, sessions.expiresAt
         FROM sessions JOIN users ON users.id = sessions.userId WHERE sessions.token = ?`
      )
      .get(token);
    if (!row) return null;
    if (new Date(row.expiresAt) < new Date()) {
      db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
      return null;
    }
    return row;
  } finally {
    db.close();
  }
}

function assertRole(req, roles) {
  const user = getRequestUser(req);
  if (!user || !roles.includes(user.role)) {
    throw Object.assign(new Error("You do not have permission to perform this action."), { status: 403 });
  }
  return user;
}

function canAccessBooking(req, booking) {
  const user = getRequestUser(req);
  if (user?.role === "admin") return true;
  if (user?.role === "customer" && booking.email.toLowerCase() === user.email.toLowerCase()) return true;
  const accessToken = req.headers["x-booking-access-token"];
  if (ALLOW_DEMO_PAYMENT_ACCESS) return true;
  return Boolean(accessToken && secureEqualText(accessToken, bookingAccessToken(booking)));
}

function assertBookingAccess(req, booking) {
  if (!canAccessBooking(req, booking)) {
    throw Object.assign(new Error("Booking access denied. Login with the booking email or use the original booking session."), { status: 403 });
  }
}

function canAccessBookingStrict(req, booking) {
  const user = getRequestUser(req);
  if (user?.role === "admin") return true;
  if (user?.role === "customer" && booking.email.toLowerCase() === user.email.toLowerCase()) return true;
  const accessToken = req.headers["x-booking-access-token"];
  return Boolean(accessToken && secureEqualText(accessToken, bookingAccessToken(booking)));
}

function assertBookingStrictAccess(req, booking) {
  if (!canAccessBookingStrict(req, booking)) {
    throw Object.assign(new Error("Coupon access denied. Login with the booking email or use the original booking session."), { status: 403 });
  }
}

function createInvoiceAndPayment(db, booking) {
  const invoiceNumber = makeInvoiceNumber(db);
  db.prepare(
    `INSERT INTO payments (id, bookingId, provider, method, transactionId, amount, status, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(makeId(db, "payments", "PAY"), booking.id, "Pending", "Cash/Card/UPI", null, 0, "Pending", nowIso());
  db.prepare(
    `INSERT INTO invoices (id, bookingId, invoiceNumber, subtotal, gstRate, gstAmount, grandTotal, issuedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(makeId(db, "invoices", "INV"), booking.id, invoiceNumber, booking.subtotal, booking.gstRate, booking.gstAmount, booking.total, nowIso());
  return invoiceNumber;
}

function queueNotification(db, channel, recipient, subject, message) {
  const id = makeId(db, "notifications", "NOT");
  db.prepare(
    `INSERT INTO notifications (id, channel, recipient, subject, message, status, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, channel, recipient, subject, message, "Queued", nowIso());
  deliverNotification(id, channel, recipient, subject, message).catch(() => {});
  return id;
}

function emailDeliveryConfigured() {
  return Boolean(SMTP_HOST && SMTP_PORT && SMTP_FROM);
}

function smsDeliveryConfigured() {
  return Boolean(TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_FROM);
}

function updateNotificationStatus(id, status) {
  const db = openDb();
  try {
    db.prepare("UPDATE notifications SET status = ? WHERE id = ?").run(status, id);
  } finally {
    db.close();
  }
}

async function deliverNotification(id, channel, recipient, subject, message) {
  if (!recipient) return;
  try {
    if (channel === "Email" && emailDeliveryConfigured()) {
      await sendSmtpEmail(recipient, subject, message);
      updateNotificationStatus(id, "Sent");
      return;
    }

    if (channel === "SMS" && smsDeliveryConfigured()) {
      const form = new URLSearchParams({
        From: TWILIO_FROM,
        To: recipient,
        Body: `${subject}: ${message}`.slice(0, 1500)
      });
      const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(TWILIO_ACCOUNT_SID)}/Messages.json`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString("base64")}`,
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: form
      });
      if (!response.ok) throw new Error("SMS delivery failed.");
      updateNotificationStatus(id, "Sent");
    }
  } catch {
    updateNotificationStatus(id, "Failed");
  }
}

function smtpEnvelopeAddress(value) {
  const match = String(value).match(/<([^>]+)>/) || String(value).match(/[^\s<>]+@[^\s<>]+/);
  return match ? match[1] || match[0] : String(value).trim();
}

function smtpHeader(value) {
  return String(value).replace(/[\r\n]+/g, " ").trim();
}

function smtpBody(value) {
  return String(value).replace(/\r?\n/g, "\r\n").replace(/^\./gm, "..");
}

function readSmtpResponse(socket) {
  return new Promise((resolvePromise, rejectPromise) => {
    let buffer = "";
    const timeout = setTimeout(() => {
      cleanup();
      rejectPromise(new Error("SMTP response timed out."));
    }, 15000);
    const cleanup = () => {
      clearTimeout(timeout);
      socket.off("data", onData);
      socket.off("error", onError);
    };
    const onError = (error) => {
      cleanup();
      rejectPromise(error);
    };
    const onData = (chunk) => {
      buffer += chunk.toString("utf8");
      const lines = buffer.split(/\r?\n/).filter(Boolean);
      const lastLine = lines.at(-1) || "";
      if (/^\d{3} /.test(lastLine)) {
        cleanup();
        const code = Number(lastLine.slice(0, 3));
        if (code >= 400) rejectPromise(new Error(`SMTP failed with ${lastLine}`));
        else resolvePromise(buffer);
      }
    };
    socket.on("data", onData);
    socket.on("error", onError);
  });
}

async function sendSmtpCommand(socket, command) {
  socket.write(`${command}\r\n`);
  return readSmtpResponse(socket);
}

async function openSmtpSocket() {
  const socket = SMTP_PORT === 465
    ? connectTls({ host: SMTP_HOST, port: SMTP_PORT, servername: SMTP_HOST })
    : connectTcp({ host: SMTP_HOST, port: SMTP_PORT });
  await once(socket, SMTP_PORT === 465 ? "secureConnect" : "connect");
  await readSmtpResponse(socket);
  return socket;
}

async function startTls(socket) {
  await sendSmtpCommand(socket, "STARTTLS");
  const secureSocket = connectTls({ socket, servername: SMTP_HOST });
  await once(secureSocket, "secureConnect");
  return secureSocket;
}

async function sendSmtpEmail(to, subject, message) {
  let socket = await openSmtpSocket();
  try {
    await sendSmtpCommand(socket, `EHLO ${SMTP_HOST}`);
    if (SMTP_TLS && SMTP_PORT !== 465) {
      socket = await startTls(socket);
      await sendSmtpCommand(socket, `EHLO ${SMTP_HOST}`);
    }
    if (SMTP_USER && SMTP_PASSWORD) {
      const token = Buffer.from(`\u0000${SMTP_USER}\u0000${SMTP_PASSWORD}`).toString("base64");
      await sendSmtpCommand(socket, `AUTH PLAIN ${token}`);
    }
    const fromAddress = smtpEnvelopeAddress(SMTP_FROM);
    const toAddress = smtpEnvelopeAddress(to);
    await sendSmtpCommand(socket, `MAIL FROM:<${fromAddress}>`);
    await sendSmtpCommand(socket, `RCPT TO:<${toAddress}>`);
    await sendSmtpCommand(socket, "DATA");
    socket.write([
      `From: ${smtpHeader(SMTP_FROM)}`,
      `To: ${smtpHeader(to)}`,
      `Subject: ${smtpHeader(subject)}`,
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=utf-8",
      "",
      smtpBody(message),
      "."
    ].join("\r\n") + "\r\n");
    await readSmtpResponse(socket);
    await sendSmtpCommand(socket, "QUIT");
  } finally {
    socket.destroy();
  }
}

function paginate(rows, query) {
  const page = Math.max(Number(query.get("page") || 1), 1);
  const pageSize = Math.min(Math.max(Number(query.get("pageSize") || 6), 1), 50);
  const start = (page - 1) * pageSize;
  return {
    items: rows.slice(start, start + pageSize),
    page,
    pageSize,
    total: rows.length,
    totalPages: Math.max(Math.ceil(rows.length / pageSize), 1)
  };
}

function sendJson(res, payload, status = 200) {
  const body = Buffer.from(JSON.stringify(payload));
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": body.length,
    ...securityHeaders()
  });
  res.end(body);
}

function sendBinary(res, body, contentType, filename) {
  res.writeHead(200, {
    "Content-Type": contentType,
    "Content-Disposition": `attachment; filename="${filename}"`,
    "Content-Length": body.length,
    ...securityHeaders()
  });
  res.end(body);
}

function securityHeaders() {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Razorpay-Signature, X-Booking-Access-Token",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Content-Security-Policy":
      "default-src 'self'; script-src 'self' 'unsafe-inline' https://checkout.razorpay.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://images.unsplash.com; connect-src 'self' https://api.razorpay.com; frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com;"
  };
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function readJson(req) {
  const raw = await readBody(req);
  if (!raw.length) return {};
  return JSON.parse(raw.toString("utf8"));
}

function rateLimited(req) {
  const ip = req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const bucket = (RATE_BUCKETS.get(ip) || []).filter((time) => now - time < 60_000);
  if (bucket.length >= 180) {
    RATE_BUCKETS.set(ip, bucket);
    return true;
  }
  bucket.push(now);
  RATE_BUCKETS.set(ip, bucket);
  return false;
}

function normalizePackagePayload(db, payload) {
  requireFields(payload, ["title", "destination", "type", "duration", "description"]);
  return {
    id: payload.id || makeId(db, "packages", "PKG"),
    title: payload.title.trim(),
    destination: payload.destination.trim(),
    type: payload.type.trim(),
    duration: payload.duration.trim(),
    guests: positiveInt(payload.guests || 1, "Guest capacity", 1, 500),
    rating: Math.min(Math.max(Number(payload.rating || 4.8), 1), 5),
    price: positiveInt(payload.price, "Price", 1),
    status: payload.status || "Active",
    image: payload.image || "",
    description: payload.description.trim(),
    itinerary: Array.isArray(payload.itinerary) ? payload.itinerary : ["Arrival support", "Guided experience", "Leisure time", "Departure assistance"]
  };
}

const ADMIN_STATUS_OPTIONS = {
  packages: ["Active", "In Review", "Archived"],
  destinations: ["Featured", "Active", "Hidden"],
  bookings: ["Pending", "Confirmed", "Completed", "Cancelled"],
  payments: ["Unpaid", PARTIAL_PAYMENT_STATUS, "Paid", "Failed", "Refunded"],
  enquiries: ["New", "Contacted", "Resolved", "Rejected"],
  reviews: ["Pending", "Approved", "Rejected"]
};

function requiredText(value, label) {
  const text = String(value ?? "").trim();
  if (!text) throw Object.assign(new Error(`${label} is required.`), { status: 400 });
  return text;
}

function optionalText(value) {
  return String(value ?? "").trim();
}

function choiceText(value, label, options) {
  const text = String(value ?? "").trim();
  if (!options.includes(text)) throw Object.assign(new Error(`${label} must be one of: ${options.join(", ")}.`), { status: 400 });
  return text;
}

function requirePackageId(db, packageId) {
  const id = requiredText(packageId, "Package");
  const travelPackage = db.prepare("SELECT * FROM packages WHERE id = ?").get(id);
  if (!travelPackage) throw Object.assign(new Error("Selected package does not exist."), { status: 400 });
  return travelPackage;
}

function bookingTotalsForPackage(db, packageId, travelers, discountRate = 0) {
  const travelPackage = requirePackageId(db, packageId);
  const baseSubtotal = positiveInt(travelers, "Travelers", 1, 50) * Number(travelPackage.price);
  const normalizedDiscountRate = Math.max(0, Math.min(Number(discountRate || 0), 5));
  const discountAmount = Math.round((baseSubtotal * normalizedDiscountRate) / 100);
  const subtotal = Math.max(baseSubtotal - discountAmount, 0);
  const gstAmount = Math.round((subtotal * GST_RATE) / 100);
  return { subtotal, gstRate: GST_RATE, gstAmount, total: subtotal + gstAmount, discountAmount };
}

function applyCouponToBooking(db, booking, payload) {
  const coupon = normalizeGuestCoupon(payload);
  if (!coupon.couponCode) return booking;
  if (Number(booking.discountAmount || 0) > 0) {
    if (booking.couponCode === coupon.couponCode) return booking;
    throw Object.assign(new Error("A coupon is already applied to this booking."), { status: 400 });
  }
  const paid = paidAmountForBooking(db, booking.id);
  if (paid > 0) throw Object.assign(new Error("Coupon token can be applied before the first payment only."), { status: 400 });
  const totals = bookingTotalsForPackage(db, booking.packageId, booking.travelers, coupon.discountRate);
  db.prepare(
    `UPDATE bookings
     SET couponCode = ?, discountRate = ?, discountAmount = ?, subtotal = ?, gstRate = ?, gstAmount = ?, total = ?
     WHERE id = ?`
  ).run(coupon.couponCode, coupon.discountRate, totals.discountAmount, totals.subtotal, totals.gstRate, totals.gstAmount, totals.total, booking.id);
  db.prepare("UPDATE invoices SET subtotal = ?, gstRate = ?, gstAmount = ?, grandTotal = ? WHERE bookingId = ?").run(
    totals.subtotal,
    totals.gstRate,
    totals.gstAmount,
    totals.total,
    booking.id
  );
  return db.prepare("SELECT * FROM bookings WHERE id = ?").get(booking.id);
}

function normalizeAdminPatchField(db, resource, key, value) {
  if (resource === "packages") {
    if (["title", "destination", "type", "duration", "description"].includes(key)) return requiredText(value, key);
    if (key === "guests") return positiveInt(value, "Guest capacity", 1, 500);
    if (key === "rating") {
      const rating = Number(value);
      if (!Number.isFinite(rating) || rating < 1 || rating > 5) throw Object.assign(new Error("Rating must be between 1 and 5."), { status: 400 });
      return Math.round(rating * 10) / 10;
    }
    if (key === "price") return positiveInt(value, "Price", 1);
    if (key === "status") return choiceText(value, "Package status", ADMIN_STATUS_OPTIONS.packages);
    if (key === "image") return optionalText(value);
  }

  if (resource === "destinations") {
    if (["name", "country", "description"].includes(key)) return requiredText(value, key);
    if (key === "status") return choiceText(value, "Destination status", ADMIN_STATUS_OPTIONS.destinations);
    if (key === "image") return optionalText(value);
  }

  if (resource === "enquiries") {
    if (key === "email") return validateEmail(value);
    if (["name", "destination", "message"].includes(key)) return requiredText(value, key);
    if (key === "budget") return optionalText(value);
    if (key === "status") return choiceText(value, "Enquiry status", ADMIN_STATUS_OPTIONS.enquiries);
  }

  if (resource === "reviews") {
    if (key === "packageId") return requirePackageId(db, value).id;
    if (["name", "message"].includes(key)) return requiredText(value, key);
    if (key === "rating") return positiveInt(value, "Rating", 1, 5);
    if (key === "status") return choiceText(value, "Review status", ADMIN_STATUS_OPTIONS.reviews);
  }

  if (resource === "blogs") {
    if (["title", "category", "excerpt"].includes(key)) return requiredText(value, key);
  }

  throw Object.assign(new Error("No valid fields to update."), { status: 400 });
}

function updateSimpleAdminResource(db, resource, id, payload, allowedFields) {
  const entries = Object.entries(payload)
    .filter(([key]) => allowedFields.includes(key))
    .map(([key, value]) => [key, normalizeAdminPatchField(db, resource, key, value)]);
  if (!entries.length) throw Object.assign(new Error("No valid fields to update."), { status: 400 });
  const result = db.prepare(`UPDATE ${resource} SET ${entries.map(([key]) => `${key} = ?`).join(", ")} WHERE id = ?`).run(...entries.map(([, value]) => value), id);
  if (!result.changes) throw Object.assign(new Error("Record not found."), { status: 404 });
}

function updateBookingFromAdmin(db, bookingId, payload) {
  const allowedFields = ["name", "email", "phone", "packageId", "travelers", "date", "notes", "status", "paymentStatus"];
  const keys = Object.keys(payload).filter((key) => allowedFields.includes(key));
  if (!keys.length) throw Object.assign(new Error("No valid fields to update."), { status: 400 });

  const current = db.prepare("SELECT * FROM bookings WHERE id = ?").get(bookingId);
  if (!current) throw Object.assign(new Error("Booking not found."), { status: 404 });

  const entries = [];
  const hasPackageChange = Object.hasOwn(payload, "packageId");
  const hasTravelerChange = Object.hasOwn(payload, "travelers");
  const nextPackageId = hasPackageChange ? requirePackageId(db, payload.packageId).id : current.packageId;
  const nextTravelers = hasTravelerChange ? positiveInt(payload.travelers, "Travelers", 1, 50) : current.travelers;

  if (Object.hasOwn(payload, "name")) entries.push(["name", requiredText(payload.name, "Customer name")]);
  if (Object.hasOwn(payload, "email")) entries.push(["email", validateEmail(payload.email)]);
  if (Object.hasOwn(payload, "phone")) entries.push(["phone", validatePhone(payload.phone)]);
  if (hasPackageChange) entries.push(["packageId", nextPackageId]);
  if (hasTravelerChange) entries.push(["travelers", nextTravelers]);
  if (Object.hasOwn(payload, "date")) entries.push(["date", validateTravelDate(payload.date)]);
  if (Object.hasOwn(payload, "notes")) entries.push(["notes", optionalText(payload.notes)]);
  if (Object.hasOwn(payload, "status")) entries.push(["status", choiceText(payload.status, "Booking status", ADMIN_STATUS_OPTIONS.bookings)]);

  const totalsChanged = hasPackageChange || hasTravelerChange;
  if (totalsChanged) {
    const totals = bookingTotalsForPackage(db, nextPackageId, nextTravelers, current.discountRate);
    entries.push(["discountAmount", totals.discountAmount], ["subtotal", totals.subtotal], ["gstRate", totals.gstRate], ["gstAmount", totals.gstAmount], ["total", totals.total]);
  }

  if (entries.length) {
    db.prepare(`UPDATE bookings SET ${entries.map(([key]) => `${key} = ?`).join(", ")} WHERE id = ?`).run(...entries.map(([, value]) => value), bookingId);
  }

  if (totalsChanged) {
    const updated = db.prepare("SELECT * FROM bookings WHERE id = ?").get(bookingId);
    db.prepare("UPDATE invoices SET subtotal = ?, gstRate = ?, gstAmount = ?, grandTotal = ? WHERE bookingId = ?").run(
      updated.subtotal,
      updated.gstRate,
      updated.gstAmount,
      updated.total,
      bookingId
    );
  }

  if (Object.hasOwn(payload, "paymentStatus")) {
    const requestedStatus = choiceText(payload.paymentStatus, "Payment status", ADMIN_STATUS_OPTIONS.payments);
    const paymentStatus = syncManualBookingPaymentStatus(db, bookingId, requestedStatus);
    db.prepare("UPDATE bookings SET paymentStatus = ? WHERE id = ?").run(paymentStatus, bookingId);
  }
}

function invoicePaymentSummary(booking, invoice, payments = []) {
  const total = Math.max(Number(invoice?.grandTotal || booking?.total || 0), 0);
  const paidPayments = payments.filter((item) => item.status === "Paid");
  const paidFromPayments = paidPayments.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const manualPaidStatus = booking?.paymentStatus === "Paid" && paidFromPayments <= 0 && total > 0;
  const paidAmount = manualPaidStatus ? total : Math.min(Math.max(paidFromPayments, 0), total);
  const balanceAmount = Math.max(total - paidAmount, 0);
  let paymentStatus = booking?.paymentStatus || "Unpaid";

  if (paidAmount > 0 && balanceAmount > 0) paymentStatus = PARTIAL_PAYMENT_STATUS;
  if (paidAmount >= total && total > 0) paymentStatus = "Paid";
  if (paidAmount <= 0 && !["Failed", "Refunded"].includes(paymentStatus)) paymentStatus = "Unpaid";

  const lastPaidPayment =
    [...paidPayments].reverse()[0] ||
    (manualPaidStatus
      ? {
          method: "Admin marked paid",
          provider: "Manual Status",
          amount: paidAmount,
          transactionId: "manual-status-update"
        }
      : null);

  return { total, paidAmount, balanceAmount, paymentStatus, lastPaidPayment };
}

function buildInvoicePdf(booking, invoice, travelPackage = {}, payment = null, payments = []) {
  const money = (value) => `INR ${Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const displayDate = (value) => {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  };
  const clean = (value) =>
    String(value ?? "")
      .replace(/[₹•–—]/g, "-")
      .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  const safe = (value) => clean(value).replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)");
  const truncate = (value, length = 64) => {
    const text = clean(value);
    return text.length > length ? `${text.slice(0, length - 3)}...` : text;
  };
  const commands = [];
  const color = {
    dark: [0.09, 0.13, 0.24],
    muted: [0.38, 0.43, 0.52],
    teal: [0.02, 0.55, 0.56],
    coral: [1, 0.42, 0.29],
    sun: [1, 0.83, 0.42],
    white: [1, 1, 1],
    soft: [0.95, 0.98, 1],
    line: [0.82, 0.88, 0.92],
    paid: [0.2, 0.62, 0.39],
    amber: [0.67, 0.42, 0.05]
  };
  const rgb = ([red, green, blue]) => `${red} ${green} ${blue}`;
  const rect = (x, y, width, height, fillColor, strokeColor = null) => {
    commands.push(`q ${rgb(fillColor)} rg ${x} ${y} ${width} ${height} re f Q`);
    if (strokeColor) commands.push(`q ${rgb(strokeColor)} RG 1 w ${x} ${y} ${width} ${height} re S Q`);
  };
  const line = (x1, y1, x2, y2, strokeColor = color.line, width = 1) => {
    commands.push(`q ${rgb(strokeColor)} RG ${width} w ${x1} ${y1} m ${x2} ${y2} l S Q`);
  };
  const text = (value, x, y, size = 10, font = "F1", textColor = color.dark) => {
    commands.push(`BT ${rgb(textColor)} rg /${font} ${size} Tf 1 0 0 1 ${x} ${y} Tm (${safe(value)}) Tj ET`);
  };
  const textRight = (value, x, y, size = 10, font = "F1", textColor = color.dark) => {
    const approximateWidth = clean(value).length * size * (font === "F2" ? 0.56 : 0.5);
    text(value, Math.max(34, x - approximateWidth), y, size, font, textColor);
  };
  const labelValue = (label, value, x, y, valueOffset = 92) => {
    text(label, x, y, 8, "F2", color.muted);
    text(truncate(value, 36), x + valueOffset, y, 9, "F1", color.dark);
  };

  const packageTitle = travelPackage?.title || "Travel Package";
  const destination = travelPackage?.destination || booking.destination || "India";
  const travelers = Number(booking.travelers || 1);
  const rate = Number(invoice.subtotal || 0) / Math.max(travelers, 1);
  const discountAmount = Number(booking.discountAmount || 0);
  const { paidAmount, balanceAmount, paymentStatus, lastPaidPayment } = invoicePaymentSummary(booking, invoice, payments);
  const statusColor = paymentStatus === "Paid" ? color.paid : paymentStatus === PARTIAL_PAYMENT_STATUS ? color.amber : color.coral;
  const statusFill = paymentStatus === "Paid" ? [0.87, 0.97, 0.91] : paymentStatus === PARTIAL_PAYMENT_STATUS ? [1, 0.96, 0.82] : [1, 0.91, 0.88];

  rect(0, 0, 595, 842, color.white);
  rect(32, 764, 531, 62, color.teal);
  rect(32, 728, 531, 36, color.soft, color.line);
  text("TOUR PLANNER INDIA", 52, 796, 20, "F2", color.white);
  text("GST Travel Tax Invoice / Bill Receipt", 52, 779, 10, "F1", color.white);
  textRight("TAX INVOICE", 543, 797, 18, "F2", color.white);
  textRight(invoice.invoiceNumber, 543, 779, 10, "F2", color.sun);

  text("GSTIN: 27TPI2026IND1Z5", 52, 743, 8, "F2", color.dark);
  text("PAN: TPIIN2026A", 184, 743, 8, "F2", color.dark);
  text(`${CONTACT_EMAIL} | ${CONTACT_PHONE}`, 306, 743, 8, "F1", color.muted);

  rect(32, 640, 252, 86, color.white, color.line);
  rect(311, 640, 252, 86, color.white, color.line);
  text("BILL FROM", 48, 705, 8, "F2", color.teal);
  text("Tour Planner India", 48, 688, 12, "F2", color.dark);
  text("Mumbai, Maharashtra, India", 48, 672, 9, "F1", color.muted);
  text("Travel Agency & Tour Management", 48, 657, 9, "F1", color.muted);
  text("BILL TO", 327, 705, 8, "F2", color.teal);
  text(truncate(booking.name, 32), 327, 688, 12, "F2", color.dark);
  text(truncate(booking.email, 34), 327, 672, 9, "F1", color.muted);
  text(truncate(booking.phone, 34), 327, 657, 9, "F1", color.muted);

  rect(32, 556, 531, 70, color.soft, color.line);
  labelValue("BOOKING ID", booking.id, 48, 604);
  labelValue("INVOICE DATE", displayDate(invoice.issuedAt), 226, 604);
  labelValue("TRAVEL DATE", displayDate(booking.date), 404, 604);
  labelValue("DESTINATION", destination, 48, 580);
  labelValue("PAYMENT", paymentStatus, 226, 580);
  labelValue("STATUS", booking.status || "Pending", 404, 580);

  rect(32, 498, 531, 34, color.teal);
  text("DESCRIPTION", 48, 511, 9, "F2", color.white);
  textRight("QTY", 352, 511, 9, "F2", color.white);
  textRight("RATE", 430, 511, 9, "F2", color.white);
  textRight("GST", 492, 511, 9, "F2", color.white);
  textRight("AMOUNT", 545, 511, 9, "F2", color.white);

  rect(32, 432, 531, 66, color.white, color.line);
  text(truncate(packageTitle, 54), 48, 475, 11, "F2", color.dark);
  text(`${booking.date} | ${travelers} traveler(s) | ${booking.notes ? truncate(booking.notes, 36) : "Standard tour package"}`, 48, 457, 8, "F1", color.muted);
  if (discountAmount > 0) text(`Coupon ${booking.couponCode || "Guest Invite"} applied: ${booking.discountRate || 0}% off (-${money(discountAmount)})`, 48, 441, 8, "F2", color.paid);
  textRight(String(travelers), 352, 468, 10, "F1", color.dark);
  textRight(money(rate), 430, 468, 10, "F1", color.dark);
  textRight(`${invoice.gstRate}%`, 492, 468, 10, "F1", color.dark);
  textRight(money(invoice.subtotal), 545, 468, 10, "F1", color.dark);

  rect(332, 284, 231, 132, color.soft, color.line);
  text("Subtotal", 352, 394, 9, "F1", color.muted);
  textRight(money(invoice.subtotal), 543, 394, 9, "F1", color.dark);
  text(`GST @ ${invoice.gstRate}%`, 352, 372, 9, "F1", color.muted);
  textRight(money(invoice.gstAmount), 543, 372, 9, "F1", color.dark);
  line(352, 357, 543, 357, color.dark, 1.2);
  text("Grand Total", 352, 338, 11, "F2", color.dark);
  textRight(money(invoice.grandTotal), 543, 338, 12, "F2", color.teal);
  text("Amount Paid", 352, 316, 10, "F2", color.paid);
  textRight(money(paidAmount), 543, 316, 11, "F2", color.paid);
  line(352, 302, 543, 302, balanceAmount > 0 ? color.coral : color.paid, 1.2);
  text("Balance Due", 352, 288, 11, "F2", balanceAmount > 0 ? color.coral : color.paid);
  textRight(money(balanceAmount), 543, 288, 12, "F2", balanceAmount > 0 ? color.coral : color.paid);

  rect(32, 284, 270, 132, color.white, color.line);
  text("PAYMENT DETAILS", 48, 394, 8, "F2", color.teal);
  text("Payment Status", 48, 372, 9, "F2", color.muted);
  rect(142, 364, 112, 20, statusFill, statusColor);
  text(paymentStatus.toUpperCase(), 150, 370, paymentStatus.length > 10 ? 7 : 8, "F2", statusColor);
  text(`Amount Paid: ${money(paidAmount)}`, 48, 342, 9, "F2", color.dark);
  text(`Balance Due: ${money(balanceAmount)}`, 48, 324, 9, "F2", balanceAmount > 0 ? color.coral : color.paid);
  text(`Last Payment: ${lastPaidPayment?.method || "Not paid yet"} - ${money(lastPaidPayment?.amount || 0)}`, 48, 306, 8, "F1", color.muted);
  text(`Transaction: ${truncate(lastPaidPayment?.transactionId || "Not paid yet", 30)}`, 48, 290, 8, "F1", color.muted);

  rect(32, 184, 531, 72, color.white, color.line);
  text("TERMS & NOTES", 48, 232, 8, "F2", color.teal);
  text("1. This is a computer-generated GST travel invoice and does not require a physical signature.", 48, 214, 8, "F1", color.muted);
  text("2. Package prices include listed inclusions only. Extra services are charged separately.", 48, 198, 8, "F1", color.muted);
  text("3. Refunds and cancellations follow the agency policy shared during booking confirmation.", 48, 188, 8, "F1", color.muted);

  line(382, 156, 532, 156, color.dark, 1);
  text("Authorised Signatory", 410, 138, 9, "F2", color.dark);
  text("Tour Planner India", 414, 124, 8, "F1", color.muted);
  text("Thank you for choosing Tour Planner India.", 32, 92, 10, "F2", color.teal);
  text(`For support, email ${CONTACT_EMAIL} or call ${CONTACT_PHONE}.`, 32, 76, 8, "F1", color.muted);

  const content = Buffer.from(commands.join("\n"), "latin1");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    `<< /Length ${content.length} >>\nstream\n${content.toString("latin1")}\nendstream`
  ];
  const parts = ["%PDF-1.4\n"];
  const offsets = [0];
  for (let index = 0; index < objects.length; index += 1) {
    offsets.push(Buffer.byteLength(parts.join(""), "latin1"));
    parts.push(`${index + 1} 0 obj\n${objects[index]}\nendobj\n`);
  }
  const xref = Buffer.byteLength(parts.join(""), "latin1");
  parts.push(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
  offsets.slice(1).forEach((offset) => parts.push(`${String(offset).padStart(10, "0")} 00000 n \n`));
  parts.push(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return Buffer.from(parts.join(""), "latin1");
}

function paidAmountForBooking(db, bookingId) {
  return Number(db.prepare("SELECT COALESCE(SUM(amount), 0) AS paid FROM payments WHERE bookingId = ? AND status = 'Paid'").get(bookingId)?.paid || 0);
}

function paymentStatusForAmount(total, paid) {
  if (paid <= 0) return "Unpaid";
  if (paid < Number(total || 0)) return PARTIAL_PAYMENT_STATUS;
  return "Paid";
}

function formatInr(value) {
  return `INR ${Number(value || 0).toLocaleString("en-IN")}`;
}

function syncManualBookingPaymentStatus(db, bookingId, requestedStatus) {
  if (!requestedStatus) return null;
  const booking = db.prepare("SELECT * FROM bookings WHERE id = ?").get(bookingId);
  if (!booking) throw Object.assign(new Error("Booking not found."), { status: 404 });
  const total = Number(booking.total || 0);
  const paid = paidAmountForBooking(db, booking.id);

  if (requestedStatus === "Unpaid" && paid > 0) {
    throw Object.assign(new Error(`This booking already has ${formatInr(paid)} paid. Add a refund before marking it unpaid.`), { status: 400 });
  }

  if (!["Paid", PARTIAL_PAYMENT_STATUS].includes(requestedStatus) || total <= 0) return requestedStatus;

  const targetPaid = requestedStatus === "Paid" ? total : Math.round(total / 2);
  const amountToRecord = Math.max(Math.min(targetPaid, total) - paid, 0);

  if (amountToRecord > 0) {
    const payment = {
      id: makeId(db, "payments", "PAY"),
      bookingId: booking.id,
      provider: "Admin Manual",
      method: requestedStatus === "Paid" ? "Manual full payment" : "Manual partial payment",
      transactionId: `admin_manual_${randomUUID()}`,
      amount: amountToRecord,
      status: "Paid",
      createdAt: nowIso()
    };
    db.prepare("INSERT INTO payments (id, bookingId, provider, method, transactionId, amount, status, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(
      ...TABLES.payments.map((key) => payment[key])
    );
  }

  return paymentStatusForAmount(total, paidAmountForBooking(db, booking.id));
}

function requestedPaymentAmount(db, booking, requestedAmount) {
  const total = Number(booking.total || 0);
  const paid = paidAmountForBooking(db, booking.id);
  const remaining = Math.max(total - paid, 0);
  if (remaining <= 0) return 0;
  const requested = Math.round(Number(requestedAmount));
  if (!Number.isFinite(requested) || requested <= 0) {
    throw Object.assign(new Error("Enter a valid payment amount."), { status: 400 });
  }
  if (requested > remaining) {
    throw Object.assign(new Error(`Payment amount cannot exceed the balance of INR ${remaining}.`), { status: 400 });
  }
  return requested;
}

function providerForPaymentMethod(method) {
  if (method === "Cash") return "Cash / Offline";
  if (method === "UPI") return "UPI QR";
  if (method === "Card") return "Card / Demo";
  if (method === "NetBanking") return "NetBanking / Demo";
  if (method === "Wallet") return "Wallet / Demo";
  return "Razorpay Demo";
}

function normalizePaymentMethod(method) {
  const normalized = String(method || "UPI").trim();
  const allowed = ["Cash", "Card", "UPI", "NetBanking", "Wallet"];
  if (!allowed.includes(normalized)) throw Object.assign(new Error("Unsupported payment method."), { status: 400 });
  return normalized;
}

const PAYMENT_SETTING_KEYS = {
  razorpayKeyId: "payments.razorpay.keyId",
  razorpayKeySecret: "payments.razorpay.keySecret",
  razorpayWebhookSecret: "payments.razorpay.webhookSecret",
  upiId: "payments.upi.id",
  upiName: "payments.upi.name"
};

function settingValue(db, key, fallback = "") {
  return String(db.prepare("SELECT value FROM app_settings WHERE key = ?").get(key)?.value || fallback || "").trim();
}

function saveSetting(db, key, value) {
  db.prepare(
    `INSERT INTO app_settings (key, value, updatedAt)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updatedAt = excluded.updatedAt`
  ).run(key, String(value || "").trim(), nowIso());
}

function readPaymentSettings(existingDb = null) {
  const db = existingDb || openDb();
  try {
    return {
      razorpayKeyId: settingValue(db, PAYMENT_SETTING_KEYS.razorpayKeyId, RAZORPAY_KEY_ID),
      razorpayKeySecret: settingValue(db, PAYMENT_SETTING_KEYS.razorpayKeySecret, RAZORPAY_KEY_SECRET),
      razorpayWebhookSecret: settingValue(db, PAYMENT_SETTING_KEYS.razorpayWebhookSecret, RAZORPAY_WEBHOOK_SECRET),
      upiId: settingValue(db, PAYMENT_SETTING_KEYS.upiId, MERCHANT_UPI_ID),
      upiName: settingValue(db, PAYMENT_SETTING_KEYS.upiName, MERCHANT_UPI_NAME)
    };
  } finally {
    if (!existingDb) db.close();
  }
}

function paymentGatewayConfig() {
  const settings = readPaymentSettings();
  const razorpayEnabled = Boolean(settings.razorpayKeyId && settings.razorpayKeySecret);
  return {
    upi: {
      enabled: Boolean(settings.upiId),
      id: settings.upiId,
      name: settings.upiName
    },
    razorpay: {
      enabled: razorpayEnabled,
      keyId: settings.razorpayKeyId || "",
      mode: razorpayEnabled ? "live" : "demo",
      hasSecret: Boolean(settings.razorpayKeySecret),
      hasWebhookSecret: Boolean(settings.razorpayWebhookSecret),
      methods: ["Card", "UPI", "NetBanking", "Wallet"]
    },
    offline: {
      enabled: true,
      methods: ["Cash"],
      adminOnly: true
    },
    demoAccess: {
      enabled: ALLOW_DEMO_PAYMENT_ACCESS,
      note: ALLOW_DEMO_PAYMENT_ACCESS ? "Local demo mode lets the payment board work for existing bookings without login." : "Booking login or access token is required."
    }
  };
}

async function createRazorpayOrder(booking, amount, method = "Card") {
  const settings = readPaymentSettings();
  if (!settings.razorpayKeyId || !settings.razorpayKeySecret) return null;
  const credentials = Buffer.from(`${settings.razorpayKeyId}:${settings.razorpayKeySecret}`).toString("base64");
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      amount: Number(amount) * 100,
      currency: "INR",
      receipt: booking.id,
      notes: { bookingId: booking.id, amount, method, source: "Tour Planner India" }
    })
  });
  if (!response.ok) throw Object.assign(new Error("Unable to create Razorpay order."), { status: 400 });
  return response.json();
}

function verifyRazorpay(orderId, paymentId, signature) {
  const { razorpayKeySecret } = readPaymentSettings();
  if (!razorpayKeySecret) throw Object.assign(new Error("Razorpay API secret is not configured."), { status: 400 });
  const expected = createHmac("sha256", razorpayKeySecret).update(`${orderId}|${paymentId}`).digest("hex");
  if (expected !== signature) throw Object.assign(new Error("Razorpay signature verification failed."), { status: 403 });
}

function markPaymentSuccess(req, bookingId, provider, method, transactionId, amount = null, existingPaymentId = null, accessAlreadyChecked = false) {
  const db = openDb();
  try {
    const booking = db.prepare("SELECT * FROM bookings WHERE id = ?").get(bookingId);
    if (!booking) throw Object.assign(new Error("Booking not found."), { status: 404 });
    if (!accessAlreadyChecked) assertBookingAccess(req, booking);
    const alreadyPaid = paidAmountForBooking(db, booking.id);
    const remaining = Math.max(Number(booking.total || 0) - alreadyPaid, 0);
    if (remaining <= 0) throw Object.assign(new Error("This booking is already fully paid."), { status: 400 });
    const paymentAmount = Math.min(Math.max(Math.round(Number(amount || remaining)), 1), remaining);
    const payment = {
      id: existingPaymentId || makeId(db, "payments", "PAY"),
      bookingId: booking.id,
      provider,
      method,
      transactionId,
      amount: paymentAmount,
      status: "Paid",
      createdAt: nowIso()
    };
    if (existingPaymentId) {
      const pendingPayment = db.prepare("SELECT * FROM payments WHERE id = ? AND bookingId = ?").get(existingPaymentId, booking.id);
      if (!pendingPayment) throw Object.assign(new Error("Pending payment record was not found."), { status: 404 });
      db.prepare("UPDATE payments SET provider = ?, method = ?, transactionId = ?, amount = ?, status = ?, createdAt = ? WHERE id = ?").run(
        payment.provider,
        payment.method,
        payment.transactionId,
        payment.amount,
        payment.status,
        payment.createdAt,
        payment.id
      );
    } else {
      db.prepare("INSERT INTO payments (id, bookingId, provider, method, transactionId, amount, status, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(
        ...TABLES.payments.map((key) => payment[key])
      );
    }
    const paidAfter = paidAmountForBooking(db, booking.id);
    const paymentStatus = paymentStatusForAmount(booking.total, paidAfter);
    db.prepare("UPDATE bookings SET paymentStatus = ?, status = ? WHERE id = ?").run(paymentStatus, "Confirmed", booking.id);
    const balance = Math.max(Number(booking.total || 0) - paidAfter, 0);
    queueNotification(db, "Email", booking.email, `Payment confirmed - ${booking.id}`, `Payment of INR ${payment.amount} was received through ${provider}. Balance pending: INR ${balance}.`);
    return payment;
  } finally {
    db.close();
  }
}

async function handleApi(req, res, url) {
  if (rateLimited(req)) return sendJson(res, { error: "Too many requests. Please try again shortly." }, 429);
  if (req.method === "OPTIONS") {
    res.writeHead(204, securityHeaders());
    return res.end();
  }

  initializeDatabase();
  const route = url.pathname.split("/").filter(Boolean);

  if (req.method === "GET" && url.pathname === "/api/health") return sendJson(res, { ok: true, database: DB_PATH });
  if (req.method === "GET" && url.pathname === "/api/config") {
    return sendJson(res, { payments: paymentGatewayConfig() });
  }

  if (route[0] === "api" && route[1] === "settings" && route[2] === "payments") {
    assertRole(req, ["admin"]);
    if (req.method === "GET") return sendJson(res, { payments: paymentGatewayConfig() });
    if (req.method === "POST") {
      const payload = await readJson(req);
      const db = openDb();
      try {
        const fields = [
          ["razorpayKeyId", PAYMENT_SETTING_KEYS.razorpayKeyId],
          ["razorpayKeySecret", PAYMENT_SETTING_KEYS.razorpayKeySecret],
          ["razorpayWebhookSecret", PAYMENT_SETTING_KEYS.razorpayWebhookSecret],
          ["upiId", PAYMENT_SETTING_KEYS.upiId],
          ["upiName", PAYMENT_SETTING_KEYS.upiName]
        ];
        for (const [payloadKey, settingKey] of fields) {
          if (Object.hasOwn(payload, payloadKey)) {
            const value = optionalText(payload[payloadKey]);
            if (value) saveSetting(db, settingKey, value);
          }
        }
        return sendJson(res, { ok: true, payments: paymentGatewayConfig() });
      } finally {
        db.close();
      }
    }
  }
  if (req.method === "GET" && url.pathname === "/api/state") return sendJson(res, { state: readState() });

  if (req.method === "POST" && url.pathname === "/api/state") return sendJson(res, { error: "Whole-state writes are disabled. Use CRUD API endpoints." }, 405);

  if (req.method === "POST" && url.pathname === "/api/reset") {
    assertRole(req, ["admin"]);
    resetDatabase();
    return sendJson(res, { ok: true, state: readState() });
  }

  if (req.method === "POST" && url.pathname === "/api/auth/login") {
    const payload = await readJson(req);
    requireFields(payload, ["email", "password", "role"]);
    const email = validateEmail(payload.email);
    const db = openDb();
    try {
      const user = db.prepare("SELECT * FROM users WHERE lower(email) = lower(?) AND role = ?").get(email, payload.role);
      if (!user || !verifyPassword(payload.password, user.password_hash, user.password_salt)) throw Object.assign(new Error("Invalid email, password, or role."), { status: 400 });
      const token = randomBytes(32).toString("base64url");
      const expiresAt = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000).toISOString();
      db.prepare("INSERT INTO sessions (token, userId, role, createdAt, expiresAt) VALUES (?, ?, ?, ?, ?)").run(token, user.id, user.role, nowIso(), expiresAt);
      return sendJson(res, { user: { ...rowToDict("users", user), token } });
    } finally {
      db.close();
    }
  }

  if (req.method === "POST" && url.pathname === "/api/auth/register") {
    const payload = await readJson(req);
    requireFields(payload, ["name", "email", "password"]);
    const email = validateEmail(payload.email);
    if (String(payload.password).length < 6) throw Object.assign(new Error("Password must be at least 6 characters."), { status: 400 });
    const db = openDb();
    try {
      if (db.prepare("SELECT 1 FROM users WHERE lower(email) = lower(?)").get(email)) throw Object.assign(new Error("An account with this email already exists."), { status: 400 });
      const record = createPasswordRecord(payload.password);
      db.prepare("INSERT INTO users (id, name, email, password_hash, password_salt, role, phone) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
        makeId(db, "users", "USR"),
        payload.name.trim(),
        email,
        record.password_hash,
        record.password_salt,
        "customer",
        payload.phone || "-"
      );
      return sendJson(res, { ok: true }, 201);
    } finally {
      db.close();
    }
  }

  if (req.method === "POST" && url.pathname === "/api/auth/logout") {
    const token = (req.headers.authorization || "").replace("Bearer ", "").trim();
    const db = openDb();
    try {
      if (token) db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
      return sendJson(res, { ok: true });
    } finally {
      db.close();
    }
  }

  if (req.method === "GET" && url.pathname === "/api/packages") {
    const db = openDb();
    try {
      let rows = tableRows(db, "packages", "title").filter((item) => item.status !== "Archived");
      const search = (url.searchParams.get("search") || "").toLowerCase();
      const destination = url.searchParams.get("destination") || "";
      const type = url.searchParams.get("type") || "";
      const sort = url.searchParams.get("sort") || "title";
      const order = url.searchParams.get("order") || "asc";
      if (search) rows = rows.filter((item) => `${item.title} ${item.destination} ${item.type}`.toLowerCase().includes(search));
      if (destination) rows = rows.filter((item) => item.destination === destination);
      if (type) rows = rows.filter((item) => item.type === type);
      if (["title", "destination", "price", "rating", "duration"].includes(sort)) {
        rows.sort((a, b) => (a[sort] > b[sort] ? 1 : -1) * (order === "desc" ? -1 : 1));
      }
      return sendJson(res, paginate(rows, url.searchParams));
    } finally {
      db.close();
    }
  }

  if (req.method === "GET" && route[0] === "api" && route[1] === "packages" && route[2]) {
    const db = openDb();
    try {
      const row = db.prepare("SELECT * FROM packages WHERE id = ?").get(route[2]);
      return row ? sendJson(res, rowToDict("packages", row)) : sendJson(res, { error: "Record not found." }, 404);
    } finally {
      db.close();
    }
  }

  if (req.method === "POST" && url.pathname === "/api/packages") {
    assertRole(req, ["admin"]);
    const payload = await readJson(req);
    const db = openDb();
    try {
      const item = normalizePackagePayload(db, payload);
      db.prepare("INSERT INTO packages (id, title, destination, type, duration, guests, rating, price, status, image, description, itinerary) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
        item.id,
        item.title,
        item.destination,
        item.type,
        item.duration,
        item.guests,
        item.rating,
        item.price,
        item.status,
        item.image,
        item.description,
        JSON.stringify(item.itinerary)
      );
      return sendJson(res, { package: item, state: readState() }, 201);
    } finally {
      db.close();
    }
  }

  if (req.method === "POST" && url.pathname === "/api/destinations") {
    assertRole(req, ["admin"]);
    const payload = await readJson(req);
    requireFields(payload, ["name", "country", "description"]);
    const db = openDb();
    try {
      const item = {
        id: payload.id || makeId(db, "destinations", "DST"),
        name: payload.name.trim(),
        country: payload.country.trim(),
        description: payload.description.trim(),
        status: payload.status || "Active",
        image: payload.image || ""
      };
      db.prepare("INSERT INTO destinations (id, name, country, description, status, image) VALUES (?, ?, ?, ?, ?, ?)").run(...TABLES.destinations.map((key) => item[key]));
      return sendJson(res, { destination: item, state: readState() }, 201);
    } finally {
      db.close();
    }
  }

  if (req.method === "POST" && url.pathname === "/api/bookings") {
    const user = assertRole(req, ["customer"]);
    const payload = await readJson(req);
    requireFields(payload, ["phone", "packageId", "travelers", "date"]);
    const email = validateEmail(user.email);
    const phone = validatePhone(payload.phone);
    const travelers = positiveInt(payload.travelers, "Travelers", 1, 50);
    const date = validateTravelDate(payload.date);
    const db = openDb();
    try {
      const travelPackage = db.prepare("SELECT * FROM packages WHERE id = ?").get(payload.packageId);
      if (!travelPackage) throw Object.assign(new Error("Selected package does not exist."), { status: 400 });
      const coupon = normalizeGuestCoupon(payload);
      const totals = bookingTotalsForPackage(db, payload.packageId, travelers, coupon.discountRate);
      const booking = {
        id: makeId(db, "bookings", "BK"),
        name: user.name,
        email,
        phone,
        packageId: payload.packageId,
        travelers,
        date,
        notes: payload.notes || "",
        couponCode: coupon.couponCode,
        discountRate: coupon.discountRate,
        discountAmount: totals.discountAmount,
        status: "Pending",
        paymentStatus: "Unpaid",
        subtotal: totals.subtotal,
        gstRate: totals.gstRate,
        gstAmount: totals.gstAmount,
        total: totals.total,
        createdAt: nowIso()
      };
      db.prepare("INSERT INTO bookings (id, name, email, phone, packageId, travelers, date, notes, couponCode, discountRate, discountAmount, status, paymentStatus, subtotal, gstRate, gstAmount, total, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
        ...TABLES.bookings.map((key) => booking[key])
      );
      const invoiceNumber = createInvoiceAndPayment(db, booking);
      queueNotification(db, "Email", booking.email, `Booking received - ${booking.id}`, `Your booking has been created. Invoice ${invoiceNumber} is ready.`);
      queueNotification(db, "SMS", phone, "Tour Planner India booking received", `Booking ${booking.id} is created. Payment is pending.`);
      return sendJson(res, { booking, bookingAccessToken: bookingAccessToken(booking), state: readState() }, 201);
    } finally {
      db.close();
    }
  }

  if (req.method === "GET" && url.pathname === "/api/bookings") {
    const user = assertRole(req, ["admin", "customer"]);
    const db = openDb();
    try {
      const packageRows = db.prepare("SELECT id, title FROM packages").all();
      const packageLookup = Object.fromEntries(packageRows.map((item) => [item.id, item.title]));
      let rows = tableRows(db, "bookings", "createdAt DESC");
      if (user.role === "customer") rows = rows.filter((item) => item.email.toLowerCase() === user.email.toLowerCase());
      const search = (url.searchParams.get("search") || "").toLowerCase();
      const status = url.searchParams.get("status") || "";
      const paymentStatus = url.searchParams.get("paymentStatus") || "";
      if (search) rows = rows.filter((item) => `${item.id} ${item.name} ${item.email} ${item.phone} ${packageLookup[item.packageId] || ""}`.toLowerCase().includes(search));
      if (status) rows = rows.filter((item) => item.status === status);
      if (paymentStatus) rows = rows.filter((item) => item.paymentStatus === paymentStatus);
      return sendJson(res, paginate(rows, url.searchParams));
    } finally {
      db.close();
    }
  }

  if (req.method === "POST" && route[0] === "api" && route[1] === "bookings" && route[3] === "coupon") {
    const payload = await readJson(req);
    requireFields(payload, ["couponCode"]);
    const db = openDb();
    try {
      const booking = db.prepare("SELECT * FROM bookings WHERE id = ?").get(route[2]);
      if (!booking) throw Object.assign(new Error("Booking not found."), { status: 404 });
      assertBookingStrictAccess(req, booking);
      const updatedBooking = applyCouponToBooking(db, booking, payload);
      queueNotification(db, "Email", updatedBooking.email, `Coupon applied - ${updatedBooking.id}`, `Coupon ${updatedBooking.couponCode} saved ${formatInr(updatedBooking.discountAmount)} on your bill.`);
      return sendJson(res, { booking: rowToDict("bookings", updatedBooking), state: readState() });
    } finally {
      db.close();
    }
  }

  if (req.method === "POST" && url.pathname === "/api/enquiries") {
    const user = assertRole(req, ["customer"]);
    const payload = await readJson(req);
    requireFields(payload, ["destination", "message"]);
    const email = validateEmail(user.email);
    const db = openDb();
    try {
      const item = { id: makeId(db, "enquiries", "ENQ"), name: user.name, email, destination: payload.destination.trim(), budget: payload.budget || "", message: payload.message.trim(), status: "New", createdAt: nowIso() };
      db.prepare("INSERT INTO enquiries (id, name, email, destination, budget, message, status, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(...TABLES.enquiries.map((key) => item[key]));
      queueNotification(db, "Email", email, `Enquiry received - ${item.id}`, "Our India travel expert will contact you shortly.");
      return sendJson(res, { enquiry: item, state: readState() }, 201);
    } finally {
      db.close();
    }
  }

  if (req.method === "POST" && url.pathname === "/api/reviews") {
    const user = assertRole(req, ["customer"]);
    const payload = await readJson(req);
    requireFields(payload, ["packageId", "message", "rating"]);
    const db = openDb();
    try {
      if (!db.prepare("SELECT 1 FROM packages WHERE id = ?").get(payload.packageId)) throw Object.assign(new Error("Selected package does not exist."), { status: 400 });
      const item = { id: makeId(db, "reviews", "REV"), name: user.name, packageId: payload.packageId, rating: positiveInt(payload.rating, "Rating", 1, 5), message: payload.message.trim(), status: "Pending", createdAt: nowIso() };
      db.prepare("INSERT INTO reviews (id, name, packageId, rating, message, status, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)").run(...TABLES.reviews.map((key) => item[key]));
      return sendJson(res, { review: item, state: readState() }, 201);
    } finally {
      db.close();
    }
  }

  if (req.method === "POST" && url.pathname === "/api/blogs") {
    assertRole(req, ["admin"]);
    const payload = await readJson(req);
    requireFields(payload, ["title", "category", "excerpt"]);
    const db = openDb();
    try {
      const item = { id: makeId(db, "blogs", "BLOG"), title: payload.title.trim(), category: payload.category.trim(), excerpt: payload.excerpt.trim(), createdAt: nowIso() };
      db.prepare("INSERT INTO blogs (id, title, category, excerpt, createdAt) VALUES (?, ?, ?, ?, ?)").run(...TABLES.blogs.map((key) => item[key]));
      return sendJson(res, { blog: item, state: readState() }, 201);
    } finally {
      db.close();
    }
  }

  if (req.method === "POST" && url.pathname === "/api/payments/create") {
    const payload = await readJson(req);
    requireFields(payload, ["bookingId"]);
    const db = openDb();
    try {
      let booking = db.prepare("SELECT * FROM bookings WHERE id = ?").get(payload.bookingId);
      if (!booking) throw Object.assign(new Error("Booking not found."), { status: 404 });
      const method = normalizePaymentMethod(payload.method);
      if (method === "Cash") assertRole(req, ["admin"]);
      else assertBookingAccess(req, booking);
      if (payload.couponCode) {
        assertBookingStrictAccess(req, booking);
        booking = applyCouponToBooking(db, booking, payload);
      }
      const paymentAmount = requestedPaymentAmount(db, booking, payload.amount);
      if (paymentAmount <= 0) throw Object.assign(new Error("This booking is already fully paid."), { status: 400 });
      const gatewaySettings = readPaymentSettings(db);
      if (method === "Card" && (!gatewaySettings.razorpayKeyId || !gatewaySettings.razorpayKeySecret)) {
        throw Object.assign(new Error("First save Razorpay API Key ID and Secret in Admin > Gateway API."), { status: 400 });
      }
      const order = payload.demo ? null : await createRazorpayOrder(booking, paymentAmount, method);
      if (order) {
        const payment = { id: makeId(db, "payments", "PAY"), bookingId: booking.id, provider: "Razorpay", method, transactionId: order.id, amount: paymentAmount, status: "Pending", createdAt: nowIso() };
        db.prepare("INSERT INTO payments (id, bookingId, provider, method, transactionId, amount, status, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(...TABLES.payments.map((key) => payment[key]));
        return sendJson(res, { ok: true, mode: "razorpay", checkout: { keyId: gatewaySettings.razorpayKeyId, orderId: order.id, amount: order.amount, currency: order.currency, name: "Tour Planner India", description: `${method} payment for booking ${booking.id}`, method, prefill: { name: booking.name, email: booking.email, contact: booking.phone } }, payment, state: readState() });
      }
      const pendingPayment = db.prepare("SELECT * FROM payments WHERE bookingId = ? AND status = 'Pending' AND transactionId IS NULL ORDER BY createdAt DESC LIMIT 1").get(booking.id);
      const payment = markPaymentSuccess(req, booking.id, providerForPaymentMethod(method), method, `tpi_demo_${randomUUID()}`, paymentAmount, pendingPayment?.id, true);
      return sendJson(res, { ok: true, mode: payload.demo ? "manual" : "demo", transactionId: payment.transactionId, payment, state: readState() });
    } finally {
      db.close();
    }
  }

  if (req.method === "POST" && url.pathname === "/api/payments/verify") {
    const payload = await readJson(req);
    requireFields(payload, ["bookingId", "razorpay_payment_id", "razorpay_order_id", "razorpay_signature"]);
    verifyRazorpay(payload.razorpay_order_id, payload.razorpay_payment_id, payload.razorpay_signature);
    const db = openDb();
    let pendingPayment = null;
    try {
      pendingPayment = db.prepare("SELECT * FROM payments WHERE bookingId = ? AND transactionId = ? AND status = 'Pending' ORDER BY createdAt DESC LIMIT 1").get(payload.bookingId, payload.razorpay_order_id);
    } finally {
      db.close();
    }
    const payment = markPaymentSuccess(req, payload.bookingId, "Razorpay", payload.method || pendingPayment?.method || "Razorpay Checkout", payload.razorpay_payment_id, pendingPayment?.amount, pendingPayment?.id);
    return sendJson(res, { ok: true, payment, state: readState() });
  }

  if (req.method === "POST" && url.pathname === "/api/payments/webhook") {
    const { razorpayWebhookSecret } = readPaymentSettings();
    if (!razorpayWebhookSecret) return sendJson(res, { error: "Razorpay webhook secret is not configured." }, 400);
    const raw = await readBody(req);
    const expected = createHmac("sha256", razorpayWebhookSecret).update(raw).digest("hex");
    if (expected !== (req.headers["x-razorpay-signature"] || "")) return sendJson(res, { error: "Invalid webhook signature." }, 403);
    const event = JSON.parse(raw.toString("utf8") || "{}");
    if (event.event === "payment.captured") {
      const entity = event.payload?.payment?.entity || {};
      const bookingId = entity.notes?.bookingId;
      if (bookingId) {
        const db = openDb();
        let pendingPayment = null;
        try {
          pendingPayment = db.prepare("SELECT * FROM payments WHERE bookingId = ? AND transactionId = ? AND status = 'Pending' ORDER BY createdAt DESC LIMIT 1").get(bookingId, entity.order_id || "");
        } finally {
          db.close();
        }
        markPaymentSuccess({ headers: {}, socket: req.socket }, bookingId, "Razorpay Webhook", entity.method || pendingPayment?.method || "Razorpay", entity.id || "", pendingPayment?.amount || Math.round(Number(entity.amount || 0) / 100), pendingPayment?.id, true);
      }
    }
    return sendJson(res, { ok: true });
  }

  if (req.method === "GET" && route[0] === "api" && route[1] === "invoices" && route[2]) {
    const db = openDb();
    try {
      const booking = db.prepare("SELECT * FROM bookings WHERE id = ?").get(route[2]);
      const invoice = db.prepare("SELECT * FROM invoices WHERE bookingId = ?").get(route[2]);
      if (!booking || !invoice) return sendJson(res, { error: "Invoice not found." }, 404);
      try {
        assertBookingAccess(req, booking);
      } catch (error) {
        return sendJson(res, { error: error.message }, error.status || 403);
      }
      const travelPackage = db.prepare("SELECT id, title, destination, duration, price FROM packages WHERE id = ?").get(booking.packageId);
      const payments = db.prepare("SELECT * FROM payments WHERE bookingId = ? ORDER BY createdAt ASC").all(booking.id);
      const payment = payments.at(-1) || null;
      if (route[3] === "pdf") {
        return sendBinary(res, buildInvoicePdf(booking, invoice, travelPackage, payment, payments), "application/pdf", `${invoice.invoiceNumber}.pdf`);
      }
      return sendJson(res, { booking: rowToDict("bookings", booking), invoice, package: travelPackage, payment, payments, paymentSummary: invoicePaymentSummary(booking, invoice, payments) });
    } finally {
      db.close();
    }
  }

  if (req.method === "GET" && url.pathname === "/api/profile") {
    const user = assertRole(req, ["admin", "customer"]);
    const db = openDb();
    try {
      const bookings = db.prepare("SELECT * FROM bookings WHERE email = ? ORDER BY createdAt DESC").all(user.email).map((row) => rowToDict("bookings", row));
      return sendJson(res, { user, bookings, invoices: tableRows(db, "invoices"), payments: tableRows(db, "payments") });
    } finally {
      db.close();
    }
  }

  if (req.method === "POST" && url.pathname === "/api/uploads") {
    assertRole(req, ["admin"]);
    const payload = await readJson(req);
    requireFields(payload, ["entityType", "entityId", "fileName", "dataUrl"]);
    if (!["package", "destination"].includes(payload.entityType)) throw Object.assign(new Error("Upload entityType must be package or destination."), { status: 400 });
    const [header, encoded] = String(payload.dataUrl).split(",");
    const mimeType = payload.mimeType || header.replace("data:", "").split(";")[0];
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(mimeType)) throw Object.assign(new Error("Only image uploads are allowed."), { status: 400 });
    const bytes = Buffer.from(encoded || "", "base64");
    if (!bytes.length || bytes.length > MAX_UPLOAD_BYTES) throw Object.assign(new Error("Upload image must be between 1 byte and 3 MB."), { status: 400 });
    mkdirSync(UPLOAD_DIR, { recursive: true });
    const safeName = payload.fileName.replace(/[^a-zA-Z0-9._-]/g, "") || "upload.bin";
    const storedName = `${randomBytes(8).toString("hex")}-${safeName}`;
    writeFileSync(join(UPLOAD_DIR, storedName), bytes);
    const item = { id: null, entityType: payload.entityType, entityId: payload.entityId, originalName: safeName, storedPath: `/uploads/${storedName}`, mimeType, size: bytes.length, uploadedAt: nowIso() };
    const db = openDb();
    try {
      item.id = makeId(db, "upload_files", "UPL");
      db.prepare("INSERT INTO upload_files (id, entityType, entityId, originalName, storedPath, mimeType, size, uploadedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(...TABLES.upload_files.map((key) => item[key]));
      return sendJson(res, { upload: item, url: item.storedPath }, 201);
    } finally {
      db.close();
    }
  }

  if (req.method === "PATCH" && route[0] === "api" && route[1] && route[2]) {
    assertRole(req, ["admin"]);
    const resource = route[1];
    const allowed = {
      packages: ["status", "title", "destination", "type", "duration", "guests", "rating", "price", "image", "description"],
      destinations: ["status", "name", "country", "description", "image"],
      bookings: ["name", "email", "phone", "packageId", "travelers", "date", "notes", "status", "paymentStatus"],
      enquiries: ["name", "email", "destination", "budget", "message", "status"],
      blogs: ["title", "category", "excerpt"],
      reviews: ["name", "packageId", "rating", "message", "status"]
    };
    if (!allowed[resource]) return sendJson(res, { error: "API endpoint not found." }, 404);
    const payload = await readJson(req);
    const db = openDb();
    try {
      if (resource === "bookings") updateBookingFromAdmin(db, route[2], payload);
      else updateSimpleAdminResource(db, resource, route[2], payload, allowed[resource]);
      return sendJson(res, { ok: true, state: readState() });
    } finally {
      db.close();
    }
  }

  return sendJson(res, { error: "API endpoint not found." }, 404);
}

function contentType(filePath) {
  return {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon"
  }[extname(filePath)] || "application/octet-stream";
}

function serveStatic(req, res, url) {
  const base = existsSync(join(FRONTEND_DIST, "index.html")) ? FRONTEND_DIST : ROOT_DIR;
  let relative = decodeURIComponent(url.pathname);
  if (relative === "/") relative = existsSync(join(FRONTEND_DIST, "index.html")) ? "/index.html" : "/index.html";
  const candidate = normalize(join(base, relative));
  const fallback = existsSync(join(FRONTEND_DIST, "index.html")) ? join(FRONTEND_DIST, "index.html") : LEGACY_INDEX;
  const filePath = candidate.startsWith(base) && existsSync(candidate) ? candidate : fallback;
  const body = readFileSync(filePath);
  res.writeHead(200, {
    "Content-Type": contentType(filePath),
    "Content-Length": body.length,
    ...securityHeaders()
  });
  res.end(body);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  try {
    if (url.pathname.startsWith("/api/")) return await handleApi(req, res, url);
    if (url.pathname.startsWith("/uploads/")) {
      const filePath = normalize(join(UPLOAD_DIR, url.pathname.replace("/uploads/", "")));
      if (!filePath.startsWith(UPLOAD_DIR) || !existsSync(filePath)) return sendJson(res, { error: "File not found." }, 404);
      const body = readFileSync(filePath);
      res.writeHead(200, { "Content-Type": contentType(filePath), "Content-Length": body.length, ...securityHeaders() });
      return res.end(body);
    }
    return serveStatic(req, res, url);
  } catch (error) {
    return sendJson(res, { error: error.message || "Server error." }, error.status || 500);
  }
});

initializeDatabase();
server.listen(PORT, HOST, () => {
  console.log(`Tour Planner React + Node running at http://${HOST}:${PORT}`);
  console.log("Open this URL in your browser to use the local app.");
});

export { server, initializeDatabase, resetDatabase, readState };
