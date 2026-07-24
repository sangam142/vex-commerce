# VEX — Enterprise Multi-Vendor E-Commerce Platform

A full-stack, multi-vendor marketplace (Amazon/Flipkart-style storefront + Shopify-style seller tooling) built with the MERN stack and TypeScript end to end.

**Stack:** React 18 · Vite · TailwindCSS · Redux Toolkit · TanStack Query · Socket.io · Recharts — Node.js · Express · TypeScript · MongoDB/Mongoose · Redis (optional) · BullMQ · JWT with refresh-token rotation · Zod · Winston · Swagger · Docker · Nginx · GitHub Actions

---

## Quick start (Docker — recommended)

```bash
docker compose up --build -d          # mongo + redis + api + nginx frontend
docker compose exec backend npx tsx src/seed/seed.ts   # seed demo data
```

Then open:

| What | URL |
|---|---|
| Storefront | http://localhost:8080 |
| API | http://localhost:5000/api/v1 |
| Swagger docs | http://localhost:5000/api/docs |
| Health check | http://localhost:5000/health |

## Quick start (manual dev mode)

Requires Node 20+ and a local MongoDB (Redis optional — the app falls back to in-memory cache/inline jobs without it).

```bash
# API
cd backend
cp .env.example .env        # point MONGO_URI at your Mongo
npm install
npm run seed                # demo users, 18 products, coupons
npm run dev                 # http://localhost:5000

# Web (second terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173 (proxies /api to :5000)
```

## Demo accounts (after seeding)

All passwords: `Password@123`

| Role | Email | See |
|---|---|---|
| Customer | customer@vex.local | Shop, cart, checkout, orders, returns |
| Seller | seller@vex.local | Seller studio: products, orders, revenue charts |
| Seller 2 | seller2@vex.local | Second store (Urban Threads) |
| Admin | admin@vex.local | Admin console: analytics, users, coupons, refunds, audit log |

Seeded coupons: `WELCOME10` (10% up to ₹500, min ₹999) · `FLAT200` (₹200 off, min ₹1,999) · `MEGA25` (25% up to ₹2,000, min ₹4,999)

## Try the full flow in 2 minutes

1. Browse as a guest, add items to cart (guest cart persists via `x-guest-id`).
2. Sign in as **customer@vex.local** — the guest cart merges automatically.
3. Checkout → apply `WELCOME10` → pick **Card/UPI (mock gateway)** → hit **Pay** (or **Fail payment** to see retry handling).
4. Open the order — keep it open. In another browser, sign in as **seller@vex.local** → Orders → advance the status. Watch the first tab update **live over Socket.io**, with a notification in the bell.
5. Download the PDF invoice from the order page.
6. As **admin@vex.local**, open the Admin console for revenue charts, refunds, return approvals, role management and the audit trail.

## Feature map

**Auth & security** — JWT access tokens (15 min) + rotating refresh tokens in HttpOnly cookies with **reuse detection** (a replayed refresh token revokes every session) · **Google & GitHub OAuth 2.0** sign-in (authorization-code flow, signed-state CSRF protection, auto account linking by verified email, passwordless accounts) that mints the same rotating-refresh session as password login · session/device list + "sign out everywhere" · email verification links · password reset via 6-digit OTP (10-min expiry, attempt limits) · TOTP two-factor auth (Google Authenticator) with a proper two-step login · RBAC with 5 roles (customer/seller/admin/delivery/support) and a permission map · Helmet, CORS, rate limiting (per-scope), Mongo-sanitization, bcrypt, audit logs

**Catalog & search** — categories/subcategories, brands, product variants (e.g. Color × Storage with per-SKU price/stock) · full-text search with weighted indexes · filters (category, brand, price, rating, availability) · 6 sort modes · autocomplete suggestions (cached) · pagination

**Cart & checkout** — persistent user carts, guest carts, automatic merge on login, save-for-later, wishlist · coupons (flat/percent, min cart, max discount, global + per-user usage limits, expiry) · 18% GST + shipping rules · address book

**Orders & payments** — optimistic, lock-free stock deduction (conditional `$inc` guarantees no overselling under concurrency, with rollback) · 9-state order state machine with enforced transitions · live order tracking via Socket.io rooms · cancel with auto-refund + stock restoration · return request/approval flow · partial & full refunds · **idempotent payment intents** · mock payment gateway that mimics a real one (create intent → confirm → webhook-style state changes → 3-attempt retry on failure) · COD · Stripe integration wired behind env keys (raw-body webhook verification) · PDF invoice generation (pdfkit) + download

**Seller & admin** — seller onboarding (customer → seller role upgrade) · product CRUD with soft deletes + optimistic concurrency (`__v`) · restock with inventory transaction history + low-stock alerts · revenue dashboard (30-day chart, top products, balance/withdrawals) · admin analytics (revenue, top sellers, customer growth — Mongo aggregation pipelines), user/role management, coupon management, refund/return resolution, reported-review moderation, support tickets, audit log

**Platform engineering** — clean architecture (routes → controllers → services → repositories → models) · typed in-process event bus driving notifications/emails/invoices · BullMQ background jobs when Redis is present, transparent inline fallback when it isn't (same for caching: Redis → in-memory) · cron maintenance (expired guest carts, coupon expiry) · centralized Zod validation · global error handler (Mongoose cast/duplicate/version conflicts mapped to clean responses) · Winston + Morgan structured logging · versioned API (`/api/v1`) · Swagger UI · Jest + Supertest tests · Docker Compose + Nginx reverse proxy (SPA + API + websockets) · GitHub Actions CI (typecheck, tests, builds, docker build)

## What works out of the box vs. what needs keys

Works with zero configuration: everything above, including payments (mock gateway + COD), live sockets, invoices, 2FA, background jobs and caching (in-memory fallbacks when Redis is absent). Emails print to the API console when SMTP isn't configured — so the verification link and password-reset OTP appear in the backend logs.

Needs credentials in `.env`: real Stripe payments/webhooks (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`), real email delivery (`SMTP_*`), and Google/GitHub social login (`GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`/`GITHUB_CLIENT_SECRET`). The OAuth flow is fully implemented — the "Continue with Google/GitHub" buttons appear automatically for whichever providers you configure, and stay hidden otherwise; register each provider's callback as `{SERVER_URL}/api/v1/auth/oauth/<provider>/callback`. Razorpay/PayPal and S3/Cloudinary uploads are designed extension points in `services/payment.service.ts` and the upload layer, not implemented.

## Project structure

```
backend/
  src/
    config/        env, db, winston logger
    models/        16 Mongoose models (users, products, orders, payments, ...)
    repositories/  generic repository layer
    services/      business logic (auth, orders, payments, analytics, ...)
    controllers/   thin HTTP handlers
    routes/v1/     versioned Express routers
    middlewares/   auth, rbac, zod validation, errors, rate limits
    validators/    Zod schemas
    events/        typed event bus + handlers
    jobs/          BullMQ / inline job layer + cron
    sockets/       Socket.io rooms & emitters
    cache/         Redis with in-memory fallback
    docs/          OpenAPI spec (served at /api/docs)
    seed/          demo data seeder
  tests/           Jest + Supertest
frontend/
  src/
    pages/         storefront, checkout, orders + seller/ + admin/ dashboards
    components/    navbar, product cards, toasts, badges, guards
    store/         Redux Toolkit (auth)
    lib/           axios client w/ refresh interceptor, socket, formatters
docker-compose.yml · frontend/Dockerfile (nginx) · backend/Dockerfile · .github/workflows/ci.yml
```

## Notes for reviewers

- Stock control is **optimistic and lock-free**: checkout decrements stock with a filtered conditional update (`stock: { $gte: qty }`), so two concurrent buyers can never oversell; failures roll back already-deducted lines. Product edits additionally use Mongoose optimistic concurrency (`__v`).
- Refresh tokens rotate on every use; the previous token's hash is invalidated, and presenting a stale token is treated as theft — all sessions are revoked.
- Payment intent creation is idempotent per order; the mock provider deliberately reproduces gateway semantics (attempts, failure recovery, webhook-driven order confirmation) so the whole order lifecycle is testable offline.
- The API keeps working without Redis by swapping the queue and cache implementations at runtime — useful for local dev, and honest about what Redis actually buys you in production.
