# Tour Planner India

Tour Planner India is a React + Node.js full-stack travel agency mega project for Indian tourism. It includes a polished responsive customer website, admin panel, SQL-backed APIs, GST booking invoices, payment tracking, uploads, blogs, reviews, and local-first setup that can run on any machine with Node.js.

## Domain

Full Stack

## Project Name

Travel Agency Website with Admin Panel and Travel Management System

## Tech Stack

- Frontend: React, Vite, plain CSS
- Backend: Node.js native HTTP server
- Database: SQLite created from SQL schema
- Authentication: PBKDF2 password hashing and session tokens
- Payments: Cash, UPI QR, and Razorpay Orders/Checkout with demo fallback
- Notifications: SMTP email and Twilio SMS when environment variables are configured
- Storage: server-side `uploads/` folder for package and destination images

## Key Features

- User registration and login
- Admin authentication with role-based access
- Dynamic package listing with search, filter, sorting, and pagination
- Destination-wise Indian travel packages
- Booking and enquiry management
- Cash, Card/Razorpay, and UPI QR payment status tracking
- GST/tax fields for Indian billing
- Booking invoice preview and PDF receipt download
- User profile page with booking history
- Admin dashboard with statistics and reports
- Package and destination image upload storage
- Blog management
- Customer review management and moderation
- Email/SMS confirmation records with optional live delivery
- Backend validation, security headers, CORS, and rate limiting
- Responsive desktop, tablet, and mobile layout
- Persistent light/dark mode
- Deployment files for Render/Railway/Docker
- Backend test suite and project report

## Demo Credentials

Admin:

```text
Email: admin@tourplannerindia.com
Password: admin123
Role: Admin
```

Customer:

```text
Email: customer@tourplannerindia.com
Password: customer123
Role: Customer
```

## Requirements

- Node.js 22 or newer
- npm

If Windows PowerShell blocks `npm`, use `npm.cmd` in the same commands.

## Project Structure

```text
.
|-- frontend/
|   |-- index.html
|   |-- public/
|   |   `-- css/style.css
|   `-- src/
|       |-- main.jsx
|       `-- react-overrides.css
|-- backend/
|   |-- server.js
|   `-- tests/api.test.js
|-- scripts/
|   `-- dev.mjs
|-- database/
|   `-- tour_planner_india.sql
|-- data/
|   `-- .gitkeep
|-- uploads/
|   `-- .gitkeep
|-- package.json
|-- package-lock.json
|-- Dockerfile
|-- DEPLOYMENT.md
|-- PROJECT_REPORT.md
|-- vercel.json
`-- README.md
```

The primary runnable app is React + Node.js. `node_modules/`, build output, logs, local databases, and uploaded files are intentionally ignored by Git.

## How To Run Locally

Install dependencies:

```powershell
npm install
```

Start frontend and backend together:

```powershell
npm run dev
```

Open:

```text
http://127.0.0.1:5000
```

The command builds the React frontend and serves it through the Node backend, so it works from one local URL.

## Production-Style Local Run

Build the React frontend:

```powershell
npm run build
```

Start the Node server:

```powershell
npm start
```

Open:

```text
http://127.0.0.1:5000
```

In this mode, Node serves the built React app and all `/api/*` routes from one local server.

## Database

The server creates this SQLite database automatically:

```text
data/tour_planner_india_node.db
```

Seed data comes from:

```text
database/tour_planner_india.sql
```

## SQL Tables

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

## Useful API Examples

```text
GET  /api/health
GET  /api/state
GET  /api/packages?search=goa&page=1&pageSize=6&sort=price&order=asc
GET  /api/bookings?page=1&pageSize=10&sort=total&order=desc
POST /api/auth/login
POST /api/auth/register
POST /api/bookings
POST /api/payments/create
POST /api/payments/verify
POST /api/uploads
PATCH /api/bookings/BK-1001
GET  /api/profile
GET  /api/invoices/BK-1001
GET  /api/invoices/BK-1001/pdf
```

Admin-only routes require:

```text
Authorization: Bearer <session-token>
```

## Vercel Frontend Deployment

This repo includes `vercel.json` so Vercel builds the React frontend from `frontend/dist`.

For a working full-stack deployment on Vercel, host the Node backend separately on Render/Railway/Docker and set this Vercel environment variable:

```text
VITE_API_BASE_URL=https://your-backend-url
```

For the simplest full-stack deployment, use Render or Railway because the Node backend serves both the React app and `/api/*` routes from one service.

## Environment Variables

Copy `.env.example` to `.env` or set the same variables in your hosting dashboard.

Important variables:

- `HOST=0.0.0.0` for deployment
- `PORT=5000` for local production mode
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` for live payments
- `MERCHANT_UPI_ID=mananarora661@okaxis` and `MERCHANT_UPI_NAME=Manan Arora` for UPI QR payments
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` for email
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` for SMS
- `ALLOWED_ORIGIN` for CORS

## Payment Gateway Setup

The project works locally without paid gateway credentials:

- Cash records an offline payment immediately.
- UPI generates a dynamic QR code for the selected booking amount and records payment after clicking `I have paid`.
- Card uses Razorpay Checkout when keys are configured; otherwise it records a local demo card payment.

For live Razorpay payments, add these values to `.env`:

```text
RAZORPAY_KEY_ID=your_key_id
RAZORPAY_KEY_SECRET=your_key_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
```

Configure the Razorpay webhook URL as:

```text
https://your-domain.com/api/payments/webhook
```

## How To Test

Run backend tests:

```powershell
npm test
```

Run a production build:

```powershell
npm run build
```

## Deployment

See `DEPLOYMENT.md` for Render, Railway, and Docker notes.

Quick deployment commands:

```powershell
npm install
npm run build
npm start
```

## Submission Report

Use `PROJECT_REPORT.md` as the project report. Add final screenshots inside `docs/screenshots/` before submission.
#
