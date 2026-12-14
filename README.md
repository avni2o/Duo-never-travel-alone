# DUO — Travel Partner & Ride Sharing Platform

**"Don't Travel Alone. Share the Journey."**

Final-Year Diploma Project — **Department of Computer Science & Engineering, Government Polytechnic College, Mau, Uttar Pradesh**.

> **Academic Prototype Notice:** DUO is an educational prototype demonstrating ride-sharing coordination, partial-route stop matching, indicative fare calculation, and simulated wallet tracking. It does **not** process real money, integrate payment gateways, or collect sensitive identity documents (Aadhaar or biometrics).

---

## Core Features

1. **Landing & Brand System**: Original DUO D+U vector logo, official slogan, live corridor preview, benefits, and safety guidelines.
2. **Authentication & Role-Based Access**:
   - Email & Password Registration/Login (`scrypt` password hashing + HMAC-signed Bearer session tokens).
   - Google Sign-In via Firebase Authentication (`signInWithPopup`).
   - Protected routes and role-protected Admin Console.
3. **Trip Creation & Partial-Route Search**:
   - Bike (1 seat) and Car (1–6 seats) trip creation with intermediate stops.
   - Direct and partial-route matching across `[pickupLocation, ...intermediateStops, destination]`.
   - Pre-seeded sample demo corridors: **Mau → Varanasi (Bike)**, **Mau → Gorakhpur (Car)**, **Azamgarh → Mau (Bike)**, **Mau → Lucknow (Car)**.
4. **Join Request & Seat Management**:
   - Duplicate request prevention, full-seat guards, and transactional seat decrements upon creator acceptance.
5. **Fare Calculator & Demo Wallet**:
   - Indicative per-person cost-sharing estimator.
   - Simulated demo wallet ledger (`credit` and `debit` entries marked Demo Only).
6. **Ride Completion, Safety & Admin Moderation**:
   - Dual ride-completion confirmation (Driver marks completed -> Passenger confirms completion).
   - Emergency contact management, safety guidelines, and complaint reporting.
   - Admin Console for managing users, trips, and complaints.

---

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js, Express.js (`server.ts`)
- **Database**: PostgreSQL with Drizzle ORM (`src/db/schema.ts`)
- **Authentication**: Firebase Auth + Server `scrypt` / HMAC Bearer verification

---

## Environment Variables (`.env.example`)

Configure the following environment variables before running outside AI Studio:

- `SQL_HOST` — PostgreSQL host or Cloud SQL Unix socket path
- `SQL_USER` — PostgreSQL read/write user
- `SQL_PASSWORD` — PostgreSQL password
- `SQL_DB_NAME` — PostgreSQL database name
- `SQL_ADMIN_USER` — PostgreSQL admin user for Drizzle schema push
- `SQL_ADMIN_PASSWORD` — PostgreSQL admin password
- `ADMIN_PASSCODE` — Optional passcode to promote an authorized user to Admin
- `ADMIN_EMAIL` — Optional email automatically assigned Admin role
- `APP_URL` — Public application URL

---

## Installation & Run Commands

```bash
# 1. Install dependencies
npm install

# 2. Push database schema to PostgreSQL
npx drizzle-kit push --config=src/db/drizzle.config.ts --force

# 3. Start full-stack dev server (port 3000)
npm run dev

# 4. Build production bundle
npm run build
npm start
```

### StackBlitz Mobile Browser Notes

1. Open the repository in StackBlitz (`node` WebContainer).
2. Add your PostgreSQL credentials in `.env` (or Environment Variables panel).
3. Run `npm install && npm run dev` in the StackBlitz terminal; open the preview URL on port `3000`.

---

## Database Tables (`database/schema.sql` & `src/db/schema.ts`)

1. `profiles`
2. `trips`
3. `join_requests`
4. `trip_participants`
5. `wallet_transactions`
6. `complaints`
7. `notifications`
