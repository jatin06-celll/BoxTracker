<p align="center">
  <img src="client/public/boxtracker-logo.jpg" alt="BoxTracker" width="300" />
</p>

<h3 align="center">See beyond the <em>send button.</em></h3>
<p align="center">AI-assisted email tracking and analytics.</p>

**Multi-user Email Tracking and Email Intelligence SaaS Platform** built with the MERN stack (MongoDB, Express.js, React, Node.js).

BoxTracker enables users to connect Gmail (OAuth 2.0) and custom SMTP accounts, send tracked emails with recipient-specific open pixels and click-redirect links, distinguish likely human engagement from automated mail scanners/proxies, analyze performance in real time, and draft or improve outreach with AI assistance.

---

## Demo Account (For Review)

You can sign in immediately using the pre-seeded demo workspace (or register your own account and click **Load Demo Data** on the Dashboard):

| Field | Value |
|---|---|
| **Email** | `demo@boxtracker.app` |
| **Password** | `DemoUser123!` |

> To (re)seed this demo user in any fresh MongoDB database:
> ```bash
> npm --prefix server run seed:demo
> ```

---

## Core Features

- **Multi-User Authentication & Session Security:** Registration, login, logout, short-lived JWT access tokens, rotating `HttpOnly` refresh-token sessions, double-submit CSRF protection (`XSRF-TOKEN` + `X-CSRF-Token`), bcrypt password hashing, and rate limiting.
- **Gmail OAuth 2.0 Integration:** Secure Google consent flow (with first-party `/start` OAuth state cookie handling), encrypted token storage, automatic access-token refresh, and account disconnection without ever asking for a Gmail password.
- **Custom SMTP Integration:** Connect any SMTP provider with live connection verification, AES-256-GCM encrypted credentials at rest, and SSRF protection blocking loopback/private/metadata IPs.
- **Email Composer & Provider Abstraction:** Unified sending pipeline across Gmail and SMTP with recipient-level tracking token generation, HTML link rewriting, and idempotency-key protection.
- **Advanced Open & Click Tracking:**
  - Unique, unpredictable per-recipient `1x1` transparent GIF tracking pixel (`/t/o/:openToken`).
  - Safe click-redirect endpoint (`/t/c/:openToken/:linkId`) with strict `http/https` + SSRF URL validation to prevent open redirects.
  - User-Agent & request classification (`likely_human`, `proxy_or_mpp`, `bot_or_scanner`, `unknown`) so automated scanners and Apple Mail Privacy Protection are not misrepresented as confirmed human reads.
- **Analytics Dashboard:** Real MongoDB-aggregated metrics (emails sent, tracked emails, recorded opens vs. likely-human opens, estimated open rate, clicks, CTR, recipient timelines, and IST `Asia/Kolkata` daily trend charts).
- **AI Intelligence (Gemini / OpenAI-compatible):** AI Email Writer, Email Rewriter, Follow-Up Generator, Reply Sentiment Analysis, Engagement Recommendations, and AI Analytics Q&A with explicit user consent controls, Zod schema validation, and daily rate/usage limits.

---

## System Architecture

BoxTracker uses a **Modular Monolith** architecture on the backend paired with a feature-organized React SPA on the frontend.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        React 18 + Vite Frontend                        │
│  LandingPage · AuthSplitPage · Dashboard · Composer · Tracking · AI      │
│  Axios (JWT + CSRF + Refresh Interceptor) · TanStack Query · Recharts  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTPS / REST JSON + Cookies
┌───────────────────────────────────▼────────────────────────────────────┐
│                    Express.js API (Modular Monolith)                   │
│  Helmet · CORS · Rate Limiter · NoSQL Sanitizer · Auth & CSRF Guards   │
├──────────────┬──────────────┬──────────────┬──────────────┬────────────┤
│ auth/        │ gmail/ &     │ emails/      │ tracking/    │ ai/        │
│ JWT +        │ smtp/        │ Provider     │ Pixel & Safe │ Gemini /   │
│ Refresh      │ OAuth2 &     │ Abstraction  │ Redirect +   │ OpenAI     │
│ Sessions     │ AES-256-GCM  │ + Idempotency│ Classifier   │ + Consent  │
└──────────────┴──────────────┴──────────────┴──────────────┴────────────┘
                                    │ Mongoose ODM (Tenant-Scoped Queries)
┌───────────────────────────────────▼────────────────────────────────────┐
│                        MongoDB Atlas (boxtracker)                      │
│  users · refreshsessions · connectedaccounts · emails · recipients     │
│  trackingevents · aiinsights                                           │
└────────────────────────────────────────────────────────────────────────┘
```

### Repository Structure

```text
BoxTracker/
├── client/                     # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── api/                # Axios client & endpoint wrappers
│   │   ├── components/ui/      # Reusable Button, Input, Modal, Table, Badge, States
│   │   ├── features/           # accounts, ai-assistant, analytics, auth, composer, dashboard, landing, settings, tracking
│   │   ├── layouts/            # AppShell (centered top navigation, search, account menu)
│   │   └── utils/              # IST (Asia/Kolkata) date/time formatting helpers
│   └── tests/                  # Vitest + Testing Library frontend tests
├── server/                     # Node.js + Express ES Module backend
│   ├── src/
│   │   ├── config/             # Environment loader & MongoDB connection
│   │   ├── controllers/        # HTTP request/response handlers
│   │   ├── middleware/         # Auth, CSRF, Zod validation, rate limiting, sanitization, errors
│   │   ├── models/             # Mongoose schemas & compound indexes
│   │   ├── modules/            # Domain services (ai, analytics, demo, emails, gmail, smtp, tracking)
│   │   ├── routes/             # Versioned /api/v1 & public /t tracking routers
│   │   ├── scripts/            # Demo user seed script (seedDemoUser.js)
│   │   ├── utils/              # AES-256-GCM crypto, SSRF guard, URL validator, tenantScope
│   │   └── validators/         # Zod schemas for env & request payloads
│   └── tests/                  # Vitest + Supertest + mongodb-memory-server test suites
├── docs/                       # Deployment & setup documentation
├── render.yaml                 # Render free-tier web service blueprint
└── package.json                # Root workspace scripts
```

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, React Router, Axios, TanStack Query, Recharts, Lucide React |
| **Backend** | Node.js (ESM), Express.js, Mongoose, Zod, JWT, bcrypt, Nodemailer, Helmet, CORS, Express Rate Limit |
| **Database** | MongoDB / MongoDB Atlas (`M0` Free Tier) |
| **AI Provider** | Google Gemini API (OpenAI-compatible endpoint) / OpenAI API |
| **Testing** | Vitest, Supertest, `mongodb-memory-server`, Testing Library (`jsdom`) |

---

## Security Highlights

- **Tenant Isolation:** Every user-owned query enforces `userId` derived strictly from the verified JWT (`req.user.id`) via `tenantScope` helpers (`findOwnedById`, `findOwnedMany`).
- **Credential Encryption at Rest:** Gmail OAuth tokens and SMTP passwords are encrypted using AES-256-GCM (`CREDENTIAL_ENCRYPTION_KEY`) and never returned in API responses.
- **SSRF & Open Redirect Prevention:** SMTP hosts and click-tracking destination URLs block loopback, private RFC1918, link-local, and cloud metadata IP ranges.
- **Request Hardening:** `helmet` security headers, strict `CORS_ORIGIN` allowlist, Zod input validation, NoSQL operator key sanitization (`$`, `.`), and `express-rate-limit` on `/api/v1` and `/api/v1/auth`.
- **Secrets Hygiene:** `server/.env` and all `.env*` files (except `.env.example`) are excluded via `.gitignore`.

---

## Test Suite & Verification Results

All automated suites run against an isolated `mongodb-memory-server` instance (backend) and `jsdom` (frontend).

| Suite / Check | Command | Scope | Result | Status |
|---|---|---|---|---|
| **Foundation & Health** | `npm run test:server` | `/api/v1/health`, 404 JSON, env validation | 3 / 3 passed | PASS |
| **Auth & Sessions** | `npm run test:server` | Register, login, `/me`, refresh rotation + CSRF, suspended users | 3 / 3 passed | PASS |
| **Models & Tenant Isolation** | `npm run test:server` | Cross-tenant read prevention (`findOwnedById`, `findOwnedMany`) | 1 / 1 passed | PASS |
| **Gmail Integration** | `npm run test:server` | OAuth config status, consent URL generation, account listing | 1 / 1 passed | PASS |
| **Gmail OAuth Launch** | `npm run test:server` | First-party `/start` launch token, `SameSite=Lax` state cookie, redirects | 5 / 5 passed | PASS |
| **SMTP & SSRF Guard** | `npm run test:server` | Private/loopback IP blocking, SMTP account validation | 2 / 2 passed | PASS |
| **Email Composer & History** | `npm run test:server` | History, senders list, payload validation | 1 / 1 passed | PASS |
| **Tracking & Safe Redirects** | `npm run test:server` | `javascript:`/SSRF URL blocking, `1x1` GIF pixel, `302` redirect | 2 / 2 passed | PASS |
| **Analytics** | `npm run test:server` | Overview metrics, click report, recipient engagement | 1 / 1 passed | PASS |
| **AI & Consent Controls** | `npm run test:server` | AI status & consent preference persistence | 1 / 1 passed | PASS |
| **Demo Data Seeding** | `npm run test:server` | Idempotent demo seed, status, and cleanup | 1 / 1 passed | PASS |
| **Security Audit** | `npm run test:server` | NoSQL injection sanitization, security headers, cross-tenant IDOR | 2 / 2 passed | PASS |
| **Deployment Config** | `npm run test:server` | `SERVE_CLIENT=true` env validation & `render.yaml` check | 2 / 2 passed | PASS |
| **Frontend UI & Navigation** | `npm run test:client` | `LandingPage` CTA, `AuthSplitPage` validation, `AppShell` nav, UI primitives | 4 / 4 passed | PASS |
| **Production Bundle** | `npm run build:client` | Vite production build (`client/dist`) | Build succeeded | PASS |

**Totals:** 12/12 backend test files (20/20 tests) + 1/1 frontend test file (3/3 tests) + production build passing.

---

## Local Development Setup

1. **Install dependencies:**
   ```bash
   npm --prefix server install
   npm --prefix client install
   ```
2. **Configure environment variables:**
   Copy `server/.env.example` to `server/.env` and fill in your MongoDB URI, secrets, Google OAuth credentials, and Gemini/OpenAI API key.
3. **Optionally seed the demo user:**
   ```bash
   npm --prefix server run seed:demo
   ```
4. **Start backend and frontend in separate terminals:**
   ```bash
   npm run dev:server   # http://localhost:5000
   npm run dev:client   # http://localhost:5173
   ```

---

## Deployment

BoxTracker supports two zero-cost deployment setups:
- **Separate Frontend (Vercel) + Backend (Render Free):** Deploy `client/` as a Vite static site on Vercel (`vercel.json` included) and `server/` as a Node web service on Render.
- **Single Free Render Service (`SERVE_CLIENT=true`):** Uses [render.yaml](render.yaml) to serve both the Express API and `client/dist` from one HTTPS origin.

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for detailed configuration steps.

---

## Author

Built by **Jatin Pathak** — [LinkedIn](https://www.linkedin.com/in/jatin-pathakk/) · [Instagram](https://www.instagram.com/jatin.pathak_/)
