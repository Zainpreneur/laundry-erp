# LaundryBiz — Laundry Business Management Software (Next.js)

Full-stack Next.js app for running a laundry/dry-cleaning business: customers, services/pricing, order tracking, payments, dashboard, and staff management.

## Stack

- **Next.js 16 (App Router)** + React 19 + TypeScript
- **Prisma + SQLite** (dev; switchable to Postgres)
- **JWT auth** via httpOnly cookie
- **Tailwind CSS v4**

## Features

- 🔐 Auth & roles — email/password, JWT session cookie, `ADMIN` / `MANAGER` / `STAFF`. First registered account becomes ADMIN.
- 👥 Customers — searchable directory with order history.
- 🧺 Services & Pricing — configurable catalog, per item/kg/load pricing; soft-delete when used in orders.
- 🧾 Orders — multi-item orders, discount/tax, status workflow `Received → In Progress → Ready for Pickup → Out for Delivery → Completed` (or `Cancelled`).
- 💳 Payments — partial/full payments (cash/card/mobile/bank/online); payment status auto-updates.
- 🖨️ Printable invoice on order detail.
- 📊 Dashboard — orders today, active orders, customers, month revenue/value, status breakdown, recent orders.
- 🧑‍💼 Staff management (admin only) — create accounts, assign roles, activate/deactivate.

## Getting Started

```bash
cp .env.example .env
npm install
npm run db:generate
npm run db:migrate
npm run db:seed   # optional demo data
npm run dev
```

Open http://localhost:3000

Seeded demo logins:

| Role  | Email                  | Password  |
|-------|------------------------|-----------|
| Admin | admin@laundrybiz.com   | Admin@123 |
| Staff | staff@laundrybiz.com   | Staff@123 |

## Scripts

- `npm run dev` — start dev server
- `npm run build` — production build
- `npm start` — run production server
- `npm run db:migrate` — apply Prisma schema (`db push` for SQLite)
- `npm run db:seed` — seed demo data

## API Routes

All under `/api`, auth required except `/api/auth/login` and `/api/auth/register`.

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`
- `GET/POST /api/customers`, `GET/PUT/DELETE /api/customers/:id`
- `GET/POST /api/services`, `PUT/DELETE /api/services/:id`
- `GET/POST /api/orders`, `GET/DELETE /api/orders/:id`, `PATCH /api/orders/:id/status`, `POST /api/orders/:id/payments`
- `GET /api/dashboard/summary`
- `GET/POST /api/users`, `PUT /api/users/:id` (admin)

## Production / Postgres

1. In `prisma/schema.prisma`, set `provider = "postgresql"` and update `DATABASE_URL`.
2. Run `npx prisma migrate dev` (or `prisma migrate deploy` in CI/prod).
3. Set a strong `JWT_SECRET`.
