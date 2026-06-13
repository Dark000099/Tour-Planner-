import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const PORT = 5999;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const TEST_DB_PATH = fileURLToPath(new URL("../../data/tour_planner_india_node_test.db", import.meta.url));
let child;
let adminToken;
let customerToken;

async function request(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: options.method || "GET",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      ...(options.bookingAccessToken ? { "X-Booking-Access-Token": options.bookingAccessToken } : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : Buffer.from(await response.arrayBuffer());
  return { status: response.status, payload };
}

async function waitForServer() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(`${BASE_URL}/api/health`);
      if (response.ok) return;
    } catch {
      // Keep waiting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Node backend did not start in time.");
}

test.before(async () => {
  rmSync(TEST_DB_PATH, { force: true });
  rmSync(`${TEST_DB_PATH}-shm`, { force: true });
  rmSync(`${TEST_DB_PATH}-wal`, { force: true });
  child = spawn(process.execPath, ["--no-warnings", "server.js"], {
    cwd: fileURLToPath(new URL("..", import.meta.url)),
    env: {
      ...process.env,
      HOST: "127.0.0.1",
      PORT: String(PORT),
      DB_PATH: TEST_DB_PATH,
      RAZORPAY_KEY_ID: "",
      RAZORPAY_KEY_SECRET: "",
      MERCHANT_UPI_ID: "mananarora661@okaxis",
      MERCHANT_UPI_NAME: "Manan Arora"
    },
    stdio: "ignore"
  });
  await waitForServer();
});

test.after(() => {
  child?.kill();
});

test("health and public state are available", async () => {
  const health = await request("/api/health");
  const config = await request("/api/config");
  const state = await request("/api/state");

  assert.equal(health.status, 200);
  assert.equal(config.status, 200);
  assert.equal(config.payload.payments.upi.id, "mananarora661@okaxis");
  assert.equal(config.payload.payments.razorpay.mode, "demo");
  assert.equal(config.payload.payments.offline.adminOnly, true);
  assert.equal(config.payload.payments.demoAccess.enabled, true);
  assert.equal(state.status, 200);
  assert.ok(state.payload.state.packages.length > 0);
  assert.equal("password_hash" in state.payload.state.users[0], false);
});

test("login supports admin and customer sessions", async () => {
  const admin = await request("/api/auth/login", {
    method: "POST",
    body: { email: "admin@tourplannerindia.com", password: "admin123", role: "admin" }
  });
  const customer = await request("/api/auth/login", {
    method: "POST",
    body: { email: "customer@tourplannerindia.com", password: "customer123", role: "customer" }
  });

  assert.equal(admin.status, 200);
  assert.equal(customer.status, 200);
  adminToken = admin.payload.user.token;
  customerToken = customer.payload.user.token;
});

test("packages support search pagination and admin protection", async () => {
  const list = await request("/api/packages?page=1&pageSize=2&sort=price&order=asc");
  const blocked = await request("/api/packages", {
    method: "POST",
    body: { title: "Blocked" }
  });

  assert.equal(list.status, 200);
  assert.equal(list.payload.items.length, 2);
  assert.equal(blocked.status, 403);
});

test("booking enquiry and review require customer login", async () => {
  const travelDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const guestBooking = await request("/api/bookings", {
    method: "POST",
    body: {
      name: "Guest Blocked",
      email: "guest-blocked@example.com",
      phone: "8923997966",
      packageId: "PKG-1001",
      travelers: 1,
      date: travelDate
    }
  });
  const guestEnquiry = await request("/api/enquiries", {
    method: "POST",
    body: { name: "Guest Query", email: "guest-query@example.com", destination: "Goa", message: "Need help" }
  });
  const guestReview = await request("/api/reviews", {
    method: "POST",
    body: { name: "Guest Review", packageId: "PKG-1001", rating: 5, message: "Great trip" }
  });
  const customerEnquiry = await request("/api/enquiries", {
    method: "POST",
    token: customerToken,
    body: { destination: "Goa", budget: "50000", message: "Need a family plan" }
  });
  const customerReview = await request("/api/reviews", {
    method: "POST",
    token: customerToken,
    body: { packageId: "PKG-1001", rating: 5, message: "Helpful team" }
  });

  assert.equal(guestBooking.status, 403);
  assert.equal(guestEnquiry.status, 403);
  assert.equal(guestReview.status, 403);
  assert.equal(customerEnquiry.status, 201);
  assert.equal(customerEnquiry.payload.enquiry.name, "Aarav Sharma");
  assert.equal(customerEnquiry.payload.enquiry.email, "customer@tourplannerindia.com");
  assert.equal(customerReview.status, 201);
  assert.equal(customerReview.payload.review.name, "Aarav Sharma");
});

test("booking creates GST invoice, custom payment, balance payment, and downloadable PDF", async () => {
  const travelDate = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const created = await request("/api/bookings", {
    method: "POST",
    token: customerToken,
    body: {
      name: "React Node Tester",
      email: "customer@tourplannerindia.com",
      phone: "8923997966",
      packageId: "PKG-1001",
      travelers: 2,
      date: travelDate,
      notes: "Node API test"
    }
  });
  assert.equal(created.status, 201);
  assert.equal(created.payload.booking.gstRate, 5);

  const paid = await request("/api/payments/create", {
    method: "POST",
    token: customerToken,
    body: { bookingId: created.payload.booking.id, method: "UPI", amount: 12345, demo: true }
  });
  const partiallyPaidBooking = paid.payload.state.bookings.find((booking) => booking.id === created.payload.booking.id);
  const partialPdf = await request(`/api/invoices/${created.payload.booking.id}/pdf`, {
    token: customerToken
  });
  const partialInvoice = await request(`/api/invoices/${created.payload.booking.id}`, {
    token: customerToken
  });
  const balance = await request("/api/payments/create", {
    method: "POST",
    token: customerToken,
    body: { bookingId: created.payload.booking.id, method: "UPI", amount: created.payload.booking.total - 12345, demo: true }
  });
  const fullyPaidBooking = balance.payload.state.bookings.find((booking) => booking.id === created.payload.booking.id);
  const pdf = await request(`/api/invoices/${created.payload.booking.id}/pdf`, {
    token: customerToken
  });

  assert.equal(paid.status, 200);
  assert.equal(paid.payload.payment.status, "Paid");
  assert.equal(paid.payload.payment.amount, 12345);
  assert.equal(paid.payload.payment.provider, "UPI QR");
  assert.equal(partiallyPaidBooking.paymentStatus, "Partially Paid");
  assert.equal(partialPdf.status, 200);
  assert.equal(partialInvoice.status, 200);
  assert.equal(partialInvoice.payload.paymentSummary.paidAmount, 12345);
  assert.equal(partialInvoice.payload.paymentSummary.balanceAmount, created.payload.booking.total - 12345);
  assert.ok(partialPdf.payload.toString("latin1").includes("Amount Paid"));
  assert.ok(partialPdf.payload.toString("latin1").includes("12,345.00"));
  assert.ok(partialPdf.payload.toString("latin1").includes("Balance Due"));
  assert.ok(partialPdf.payload.toString("latin1").includes(Number(created.payload.booking.total - 12345).toLocaleString("en-IN")));
  assert.equal(balance.status, 200);
  assert.equal(fullyPaidBooking.paymentStatus, "Paid");
  assert.equal(pdf.status, 200);
  assert.ok(pdf.payload.length > 200);
});

test("admin payment status syncs invoice paid and balance amounts", async () => {
  const travelDate = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const created = await request("/api/bookings", {
    method: "POST",
    token: customerToken,
    body: {
      name: "Manual Invoice Tester",
      email: "customer@tourplannerindia.com",
      phone: "8923997966",
      packageId: "PKG-1001",
      travelers: 2,
      date: travelDate,
      notes: "Admin status test"
    }
  });
  const updated = await request(`/api/bookings/${created.payload.booking.id}`, {
    method: "PATCH",
    token: adminToken,
    body: { paymentStatus: "Partially Paid" }
  });
  const booking = updated.payload.state.bookings.find((item) => item.id === created.payload.booking.id);
  const payments = updated.payload.state.payments.filter((item) => item.bookingId === created.payload.booking.id && item.status === "Paid");
  const invoice = await request(`/api/invoices/${created.payload.booking.id}`, {
    token: adminToken
  });
  const pdf = await request(`/api/invoices/${created.payload.booking.id}/pdf`, {
    token: adminToken
  });

  assert.equal(created.status, 201);
  assert.equal(updated.status, 200);
  assert.equal(booking.paymentStatus, "Partially Paid");
  assert.equal(payments.length, 1);
  assert.equal(payments[0].amount, Math.round(created.payload.booking.total / 2));
  assert.equal(invoice.payload.paymentSummary.paidAmount, Math.round(created.payload.booking.total / 2));
  assert.equal(invoice.payload.paymentSummary.balanceAmount, created.payload.booking.total - Math.round(created.payload.booking.total / 2));
  assert.ok(pdf.payload.toString("latin1").includes("Amount Paid"));
  assert.ok(pdf.payload.toString("latin1").includes("Balance Due"));
  assert.ok(pdf.payload.toString("latin1").includes(Math.round(created.payload.booking.total / 2).toLocaleString("en-IN")));
});

test("guest invite coupon applies a 2 to 5 percent booking discount", async () => {
  const travelDate = new Date(Date.now() + 64 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const created = await request("/api/bookings", {
    method: "POST",
    token: customerToken,
    body: {
      name: "Guest Coupon Tester",
      email: "guest-coupon@example.com",
      phone: "8923997966",
      packageId: "PKG-1001",
      travelers: 2,
      date: travelDate,
      notes: "Guest invite coupon",
      couponCode: "TPI-GUEST-AB12CD",
      discountRate: 4
    }
  });
  const pdf = await request(`/api/invoices/${created.payload.booking.id}/pdf`, {
    bookingAccessToken: created.payload.bookingAccessToken
  });

  assert.equal(created.status, 201);
  assert.equal(created.payload.booking.couponCode, "TPI-GUEST-AB12CD");
  assert.equal(created.payload.booking.discountRate, 4);
  assert.ok(created.payload.booking.discountAmount > 0);
  assert.equal(created.payload.booking.subtotal + created.payload.booking.gstAmount, created.payload.booking.total);
  assert.equal(pdf.status, 200);
  assert.ok(pdf.payload.toString("latin1").includes("Coupon TPI-GUEST-AB12CD applied"));
});

test("admin can record cash payments and professionally edit records", async () => {
  const travelDate = new Date(Date.now() + 68 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const created = await request("/api/bookings", {
    method: "POST",
    token: customerToken,
    body: {
      name: "Admin Cash Tester",
      email: "admin-cash@example.com",
      phone: "8923997966",
      packageId: "PKG-1001",
      travelers: 1,
      date: travelDate,
      notes: "Admin cash payment"
    }
  });
  const cash = await request("/api/payments/create", {
    method: "POST",
    token: adminToken,
    body: { bookingId: created.payload.booking.id, method: "Cash", amount: 2000, demo: true }
  });
  const editedBooking = await request(`/api/bookings/${created.payload.booking.id}`, {
    method: "PATCH",
    token: adminToken,
    body: { name: "Admin Edited Traveller", travelers: 2, notes: "Edited by admin desk" }
  });
  const editedPackage = await request("/api/packages/PKG-1001", {
    method: "PATCH",
    token: adminToken,
    body: { title: "Edited Golden Triangle Tour", price: 24500, status: "Active" }
  });
  const editedBlog = await request("/api/blogs/BLOG-1001", {
    method: "PATCH",
    token: adminToken,
    body: { title: "Edited India Travel Guide", category: "Guides" }
  });
  const booking = editedBooking.payload.state.bookings.find((item) => item.id === created.payload.booking.id);
  const invoice = editedBooking.payload.state.invoices.find((item) => item.bookingId === created.payload.booking.id);

  assert.equal(created.status, 201);
  assert.equal(cash.status, 200);
  assert.equal(cash.payload.payment.provider, "Cash / Offline");
  assert.equal(cash.payload.payment.amount, 2000);
  assert.equal(editedBooking.status, 200);
  assert.equal(booking.name, "Admin Edited Traveller");
  assert.equal(booking.travelers, 2);
  assert.equal(invoice.grandTotal, booking.total);
  assert.equal(editedPackage.status, 200);
  assert.equal(editedBlog.status, 200);
});

test("card gateway asks for saved Razorpay API keys first", async () => {
  const travelDate = new Date(Date.now() + 75 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const created = await request("/api/bookings", {
    method: "POST",
    token: customerToken,
    body: {
      name: "Card Demo Tester",
      email: "customer@tourplannerindia.com",
      phone: "8923997966",
      packageId: "PKG-1001",
      travelers: 1,
      date: travelDate,
      notes: "Card gateway fallback"
    }
  });
  const paid = await request("/api/payments/create", {
    method: "POST",
    token: customerToken,
    body: { bookingId: created.payload.booking.id, method: "Card", amount: 5000 }
  });

  assert.equal(created.status, 201);
  assert.equal(paid.status, 400);
  assert.match(paid.payload.error, /Razorpay API Key ID and Secret/);
});

test("customer booking ownership keeps payment and invoice access working", async () => {
  const travelDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const created = await request("/api/bookings", {
    method: "POST",
    token: customerToken,
    body: {
      name: "Wrong Form Name",
      email: "wrong-form-email@example.com",
      phone: "8923997966",
      packageId: "PKG-1001",
      travelers: 1,
      date: travelDate,
      notes: "Ownership regression"
    }
  });
  const cashBlocked = await request("/api/payments/create", {
    method: "POST",
    token: customerToken,
    body: { bookingId: created.payload.booking.id, method: "Cash", amount: 1000, demo: true }
  });
  const paid = await request("/api/payments/create", {
    method: "POST",
    token: customerToken,
    body: { bookingId: created.payload.booking.id, method: "UPI", amount: 1000, demo: true }
  });
  const invoice = await request(`/api/invoices/${created.payload.booking.id}/pdf`, {
    token: customerToken
  });

  assert.equal(created.status, 201);
  assert.equal(created.payload.booking.name, "Aarav Sharma");
  assert.equal(created.payload.booking.email, "customer@tourplannerindia.com");
  assert.equal(cashBlocked.status, 403);
  assert.equal(paid.status, 200);
  assert.equal(paid.payload.payment.provider, "UPI QR");
  assert.equal(invoice.status, 200);
  assert.ok(invoice.payload.length > 200);
});

test("booking access token allows UPI and invoice actions but rejects cash and card before API setup", async () => {
  const travelDate = new Date(Date.now() + 105 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const created = await request("/api/bookings", {
    method: "POST",
    token: customerToken,
    body: {
      name: "Guest Payment Tester",
      email: "guest-payment@example.com",
      phone: "8923997966",
      packageId: "PKG-1001",
      travelers: 1,
      date: travelDate,
      notes: "Guest token payment"
    }
  });
  const cash = await request("/api/payments/create", {
    method: "POST",
    bookingAccessToken: created.payload.bookingAccessToken,
    body: { bookingId: created.payload.booking.id, method: "Cash", amount: 1000, demo: true }
  });
  const card = await request("/api/payments/create", {
    method: "POST",
    bookingAccessToken: created.payload.bookingAccessToken,
    body: { bookingId: created.payload.booking.id, method: "Card", amount: 500 }
  });
  const couponWithoutToken = await request(`/api/bookings/${created.payload.booking.id}/coupon`, {
    method: "POST",
    body: { couponCode: "TPI-GUEST-5-PAY999" }
  });
  const upi = await request("/api/payments/create", {
    method: "POST",
    bookingAccessToken: created.payload.bookingAccessToken,
    body: { bookingId: created.payload.booking.id, method: "UPI", amount: 500, demo: true, couponCode: "TPI-GUEST-5-PAY999" }
  });
  const invoice = await request(`/api/invoices/${created.payload.booking.id}/pdf`, {
    bookingAccessToken: created.payload.bookingAccessToken
  });
  const discountedBooking = upi.payload.state.bookings.find((booking) => booking.id === created.payload.booking.id);

  assert.equal(created.status, 201);
  assert.ok(created.payload.bookingAccessToken);
  assert.equal(cash.status, 403);
  assert.equal(card.status, 400);
  assert.equal(couponWithoutToken.status, 403);
  assert.equal(invoice.status, 200);
  assert.ok(invoice.payload.length > 200);
  assert.equal(upi.status, 200);
  assert.equal(upi.payload.payment.provider, "UPI QR");
  assert.equal(discountedBooking.couponCode, "TPI-GUEST-5-PAY999");
  assert.equal(discountedBooking.discountRate, 5);
  assert.ok(discountedBooking.discountAmount > 0);
});

test("local demo board can pay existing bookings without login", async () => {
  const travelDate = new Date(Date.now() + 120 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const created = await request("/api/bookings", {
    method: "POST",
    token: customerToken,
    body: {
      name: "Existing Board Tester",
      email: "existing-board@example.com",
      phone: "8923997966",
      packageId: "PKG-1001",
      travelers: 1,
      date: travelDate,
      notes: "No auth board payment"
    }
  });
  const cash = await request("/api/payments/create", {
    method: "POST",
    body: { bookingId: created.payload.booking.id, method: "Cash", amount: 1000, demo: true }
  });
  const invoice = await request(`/api/invoices/${created.payload.booking.id}/pdf`);
  const cardBooking = await request("/api/bookings", {
    method: "POST",
    token: customerToken,
    body: {
      name: "Existing Board Card Tester",
      email: "existing-board-card@example.com",
      phone: "8923997966",
      packageId: "PKG-1001",
      travelers: 1,
      date: travelDate,
      notes: "No auth card board payment"
    }
  });
  const card = await request("/api/payments/create", {
    method: "POST",
    body: { bookingId: cardBooking.payload.booking.id, method: "Card", amount: 500 }
  });

  assert.equal(cash.status, 403);
  assert.equal(invoice.status, 200);
  assert.ok(invoice.payload.length > 200);
  assert.equal(card.status, 400);
  assert.match(card.payload.error, /Razorpay API Key ID and Secret/);
});

test("admin can save payment API settings permanently", async () => {
  const saved = await request("/api/settings/payments", {
    method: "POST",
    token: adminToken,
    body: { razorpayKeyId: "rzp_test_saved_once", razorpayKeySecret: "secret_saved_once" }
  });
  const loaded = await request("/api/settings/payments", {
    token: adminToken
  });

  assert.equal(saved.status, 200);
  assert.equal(saved.payload.payments.razorpay.keyId, "rzp_test_saved_once");
  assert.equal(saved.payload.payments.razorpay.mode, "live");
  assert.equal(saved.payload.payments.razorpay.hasSecret, true);
  assert.equal(loaded.status, 200);
  assert.equal(loaded.payload.payments.razorpay.keyId, "rzp_test_saved_once");
  assert.equal(loaded.payload.payments.razorpay.hasSecret, true);
});
