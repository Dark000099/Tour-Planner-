# Project Report: Travel Agency Website with Admin Panel

## Project Overview

Tour Planner India is a React + Node.js full-stack travel agency management system focused on Indian destinations. It includes a responsive customer landing page, travel booking workflows, SQL-backed CRUD APIs, and an admin panel for managing packages, bookings, destinations, enquiries, content, reviews, payments, and reports.

## Objectives

- Build a modern responsive travel website for desktop, tablet, and mobile.
- Provide customer login, registration, package discovery, booking, enquiries, payments, invoices, profile history, blogs, and reviews.
- Provide admin authentication and management for packages, destinations, bookings, enquiries, customers, blogs, reviews, uploads, reports, and payment statuses.
- Store backend data in SQL tables using SQLite for local development.
- Make the app runnable on any local machine with Node.js, not tied to one PC.

## Technology Stack

- Frontend: React, Vite, CSS3
- Backend: Node.js native HTTP server
- Database: SQLite with SQL schema file
- Authentication: PBKDF2 password hashing with session tokens
- Payments: Razorpay Orders/Checkout with verified demo fallback
- Uploads: Server upload folder with SQL file records
- Notifications: SMTP email and Twilio SMS integrations through environment variables

## Implemented Features

- Secure backend login/register with hashed passwords and role-based access.
- CRUD APIs for packages, destinations, bookings, enquiries, blogs, reviews, payments, invoices, uploads, and profile data.
- Dynamic package listing with search, filtering, sorting, and pagination.
- Destination-wise package browsing for Indian travel locations.
- Booking workflow with 5% GST calculation, invoice creation, PDF receipt generation, payment record creation, and notification records.
- Razorpay Orders/Checkout integration with signature verification, webhook verification, and UPI demo fallback.
- Admin dashboard with booking, revenue, customer, enquiry, content, review, and report statistics.
- Image upload endpoint that stores package/destination files in `uploads/`.
- Customer profile section with booking history, payment status, total amount, and invoice number.
- Blog publishing and customer review moderation.
- Responsive mobile menu and adaptive layouts.
- Persistent dark mode.
- SMTP email and Twilio SMS adapters using environment variables.
- Security headers, configurable CORS origin, and basic API rate limiting.
- Deployment files for Render/Railway/Docker hosting.
- Node test suite for backend authentication, protected routes, booking, invoices, payments, and pagination.

## Database Tables

- `users`
- `sessions`
- `destinations`
- `packages`
- `bookings`
- `payments`
- `invoices`
- `enquiries`
- `blogs`
- `reviews`
- `upload_files`
- `notifications`

## Screenshots

The `docs/screenshots/` folder includes submission-ready PNG placeholders for these screens. Replace them with live captures after running the app if exact UI screenshots are required by the evaluator.

- `home-page.png`
- `packages-page.png`
- `booking-payment.png`
- `customer-profile.png`
- `admin-dashboard.png`
- `mobile-menu.png`

## How To Run

```powershell
npm install
npm run dev
```

Open `http://127.0.0.1:5000`.

For production-style local mode:

```powershell
npm run build
npm start
```

Open `http://127.0.0.1:5000`.

## How To Test

```powershell
npm test
```

## Production Notes

- Add real Razorpay, SMTP, and Twilio credentials in the hosting dashboard.
- For high traffic, move from local SQLite/uploads to hosted database and cloud object storage.
- Add platform-level monitoring, backups, and managed logs for production operations.
