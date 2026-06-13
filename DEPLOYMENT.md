# Deployment Guide

## Recommended Setup

- Deploy the project as one Node.js web service.
- Build the React app with Vite, then let `backend/server.js` serve `frontend/dist`.
- The SQLite database is created automatically from `database/tour_planner_india.sql` at startup.
- `Dockerfile`, `render.yaml`, `railway.json`, and `Procfile` are included.
- For high-traffic production, replace SQLite/local uploads with hosted PostgreSQL/MySQL and object storage such as S3 or Cloudinary.

## Local Production Check

```powershell
npm install
npm run build
npm start
```

Open `http://127.0.0.1:5000`.

## Render

1. Push the project to GitHub.
2. Create a new Render Web Service from the repository.
3. Render can read `render.yaml`, or you can configure manually:
   - Runtime: Node
   - Build command: `npm install && npm run build`
   - Start command: `npm start`
   - Environment variable: `HOST=0.0.0.0`
4. Open the deployed service URL.
5. Add the environment variables from `.env.example` in Render Dashboard.

## Railway

1. Create a new Railway project from GitHub.
2. Set the build command to `npm install && npm run build`.
3. Set the start command to `npm start`.
4. Add environment variable `HOST=0.0.0.0`.
5. Railway provides `PORT` automatically, and `backend/server.js` reads it.
6. Add the environment variables from `.env.example` in Railway Variables.

## Docker

Build:

```powershell
docker build -t tour-planner-india .
```

Run:

```powershell
docker run --rm -p 5000:5000 -e HOST=0.0.0.0 tour-planner-india
```

Open `http://127.0.0.1:5000`.

## Vercel

Use Vercel for the React frontend only if the backend is deployed separately. The repo includes `vercel.json` with:

- Install command: `npm install`
- Build command: `npm run build`
- Output directory: `frontend/dist`

Set this Vercel environment variable so the frontend can call the deployed Node backend:

```text
VITE_API_BASE_URL=https://your-backend-url
```

For the simplest full-stack deployment, prefer Render, Railway, or Docker because the Node server serves both frontend and backend routes together. Vercel serverless functions are not ideal for this current SQLite/upload-based backend without further conversion.

## Production Checklist

- Move secrets and gateway keys into environment variables.
- Configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` for live Razorpay Orders/Checkout verification.
- Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM` for real email delivery.
- Configure `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_FROM` for real SMS delivery.
- Set `ALLOWED_ORIGIN` to your deployed frontend origin instead of `*`.
- Use HTTPS and a production database with backups.
- Store uploads outside the repo filesystem.
- Keep `RATE_LIMIT_WINDOW_SECONDS` and `RATE_LIMIT_MAX_REQUESTS` tuned for expected traffic.
- Add managed logs/alerts on the hosting platform for stronger audit trails.

## Live Integrations

- Razorpay: `/api/payments/create` creates an order when Razorpay env vars are present; `/api/payments/verify` verifies the Checkout signature; `/api/payments/webhook` verifies webhook signatures.
- Email: booking, enquiry, and payment notifications are sent through SMTP when configured, otherwise saved as queued notification records.
- SMS: booking SMS confirmations are sent through Twilio REST API when configured, otherwise saved as queued notification records.
