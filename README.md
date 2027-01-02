<p align="center">
	<img src="https://drive.google.com/uc?export=view&id=157D1c8TFTpM1ivRzzrCvkvAiFVpxdiIb" alt="Nova Reservations Logo" width="160" />
</p>

# Nova Reservations

## Nova Reservations – Project Overview

This workspace hosts three primary applications:

- apps/api – Express + MongoDB backend with Socket.IO
- apps/admin – Admin dashboard (Next.js) for managing hotels, rooms, reservations
- apps/web – Customer-facing site (Next.js) with booking flow and live availability

### Recent Enhancements

- Admin dashboard metrics endpoint `/api/admin/dashboard` integrated and consumed
- Admin tables: search/filter for Rooms & Reservations, improved loading states
- Real-time reservation status updates and room availability via Socket.IO
- Consistent API base URL handling across web/admin clients

### Environment Variables

Copy the example files for local development, then set the values in each app:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
cp apps/admin/.env.example apps/admin/.env.local
```

The API example includes MongoDB, JWT, allowed origins, Google Identity Services,
initial-owner setup, and SMTP settings. The web and admin examples contain only
public API and Google client IDs. Never put SMTP passwords, JWT secrets, or
Google client secrets in a `NEXT_PUBLIC_*` variable.

### Quick Start

```bash
pnpm install

# Start API first (ensure MONGO_URI is set)
pnpm --filter api dev

# Start Admin and Web apps
pnpm --filter admin dev
pnpm --filter web dev
```

### Notes

- Browser sessions use an HttpOnly cookie and CSRF protection; auth tokens are not
  stored in browser local storage. Each Next.js app proxies browser API requests
  through its own same-origin `/api` route.
- Web app listens for `availability:update` events to show live room availability.
- API emits `reservation:status` on updates to keep admin views in sync.

## Using this example

<p>
	<a href="https://nodejs.org"><img src="https://img.shields.io/badge/Node-%3E%3D22.23.4-339933?style=flat&logo=node.js&logoColor=white" alt="Node.js" /></a>
	<a href="https://pnpm.io"><img src="https://img.shields.io/badge/pnpm-9.x-F69220?style=flat&logo=pnpm&logoColor=white" alt="pnpm" /></a>
	<a href="https://turbo.build/repo"><img src="https://img.shields.io/badge/TurboRepo-2.x-000000?style=flat&logo=vercel&logoColor=white" alt="TurboRepo" /></a>
	<a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat&logo=typescript&logoColor=white" alt="TypeScript" /></a>
	<a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-16-000000?style=flat&logo=next.js&logoColor=white" alt="Next.js" /></a>
	<a href="https://www.mongodb.com"><img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat&logo=mongodb&logoColor=white" alt="MongoDB" /></a>
</p>

## Overview

Nova Reservations is a full-stack, monorepo-based reservation management system designed to streamline hotel, room, transport, and staff operations through a modern, scalable architecture. The platform includes a customer-facing web application, a dedicated admin dashboard, and a secure API backend, all built with performance, maintainability, and real-world usability in mind.

The system supports core reservation features such as room and transport bookings, availability tracking, double-booking prevention, amenities management, staff and role-based access control (RBAC), and real-time administrative oversight. Nova Reservations leverages modern technologies including Next.js, Node.js (Express), TypeScript, MongoDB, and TurboRepo, with a pnpm-based CI/CD pipeline ensuring consistent code quality through automated formatting, linting, type-checking, and builds.

Designed as a production-ready solution, Nova Reservations follows best practices in modular architecture, secure authentication, scalable API design, and continuous integration, making it suitable for real-world deployment as well as academic and professional portfolio use.

## Features

- Booking: rooms and transport with availability tracking
- Double-booking prevention: validation in reservation logic
- Amenities: CRUD and association with rooms/hotels
- Reviews: user-generated ratings and feedback
- Staff management: roles, permissions, and RBAC
- Authentication: JWT-secured endpoints with protected routes
- Admin oversight: dedicated dashboard for operations
- Modular monorepo: shared UI and configs, easy scaling

## Tech Stack

- Frontend: Next.js (Apps: `web`, `admin`)
- Backend: Node.js + Express (App: `api`)
- Language: TypeScript across apps and packages
- Database: MongoDB via Mongoose
- Monorepo: TurboRepo + pnpm workspaces
- Tooling: Biome (format/lint), ESLint (app-level), Zod (validation), JWT (auth)

## Monorepo Structure

```
apps/
	admin/    # Next.js admin dashboard (port 3001)
	web/      # Next.js customer-facing app (port 3000)
	api/      # Express API backend (default port 4000)
packages/
	ui/                 # Shared UI components
	eslint-config/      # Shared ESLint configuration
	typescript-config/  # Shared TypeScript configuration
```

## Getting Started

### Prerequisites

- Node.js ≥ 22.23.4
- pnpm ≥ 9
- MongoDB (local or Atlas connection string)

### 1) Install dependencies

```bash
nvm install
nvm use
pnpm install
```

The repository pins Node.js `22.23.4` in `.nvmrc`. Use this version (or a
newer Node.js runtime whose bundled c-ares includes the SRV compression fix)
for Atlas `mongodb+srv://` connections. The API detects affected c-ares builds
and fails with a sanitized diagnostic instead of attempting a broken SRV lookup.

### 2) Environment configuration

Copy the example environment files as shown above. Set `MONGO_URI` and generate
a `JWT_SECRET` with at least 32 random bytes (for example,
`openssl rand -base64 48`) in `apps/api/.env` before starting the API. Set
`INITIAL_ADMIN_SETUP_SECRET` to a separate random value of at least 32 bytes when
using the one-time owner setup flow. For local Google sign-in,
configure a Google OAuth 2.0 Web client with JavaScript origins
`http://localhost:3000` and `http://localhost:3001`; set its client ID in the API,
web, and admin environments. No OAuth redirect URI is used: the browser sends a
Google ID token to the API, which verifies its signature, issuer, audience, and
expiration.

### 3) Start development

Start everything via TurboRepo:

```bash
pnpm dev
```

Or run apps individually:

```bash
pnpm dev:api    # API on http://localhost:4000
pnpm dev:web    # Web on http://localhost:3000
pnpm dev:admin  # Admin on http://localhost:3001
```

## Build & Production

Build all apps:

```bash
pnpm build
```

Build specific apps:

```bash
pnpm build:web
pnpm build:admin
```

Run Next.js apps in production:

```bash
pnpm --filter web start    # web on port 3000
pnpm --filter admin start  # admin on port 3001
```

Run the API in production (compiled to `dist/`):

```bash
pnpm --filter api build
node apps/api/dist/server.js
```

## Quality & CI

- Format & lint (Biome across the monorepo):

```bash
pnpm format     # format with Biome
pnpm lint       # lint with Biome
```

- Type-check (TurboRepo orchestrates app checks):

```bash
pnpm typecheck
```

- API regression tests:

```bash
pnpm --filter api test
```

- App-level ESLint (optional, inside Next.js apps):

```bash
pnpm --filter web lint
pnpm --filter admin lint
```

TurboRepo can use remote caching for faster CI; see `turbo.json` for configured pipelines.

## API Overview

Base URL: `http://localhost:4000/api`

Available route groups (REST):

- `/hotels`
- `/rooms`
- `/transports`
- `/reservations`
- `/auth`
- `/users`
- `/staff`
- `/reviews`
- `/amenities`
- `/payments`
- `/availability`

The API uses signed JWT sessions and backend-enforced role checks.

Browser authentication is delivered through a secure, HttpOnly session cookie.
The API still accepts signed bearer tokens for existing non-browser clients during
the transition. Public customer registration always creates a `CUSTOMER`; the
client cannot request an administrative role.

### Authentication and administrator onboarding

- `GET /api/auth/csrf` initializes the CSRF token.
- `POST /api/auth/register` creates customer accounts only.
- `POST /api/auth/login` accepts an `audience` of `customer` or `admin`.
- `POST /api/auth/google` accepts a Google ID token verified by the API.
- `GET /api/auth/me` returns the signed-in account.
- `POST /api/auth/logout` clears the browser session.
- `POST /api/auth/forgot-password` returns a generic recovery response.
- `POST /api/auth/reset-password` accepts a single-use token valid for 30 minutes.
- `POST /api/auth/google/link` links a verified Google identity to the current
  account only when the email addresses match.
- `GET /api/auth/admin/setup-status` reveals only whether initial setup is
  available; `POST /api/auth/admin/setup` requires the one-time setup secret.
- `POST /api/auth/admin/invitations/accept` accepts a valid single-use invitation.
- `GET /api/admin/administrators`, `POST /api/admin/invitations`, and
  `PATCH /api/admin/administrators/:id` are restricted to owners and admins.

Administrator invitations are stored as SHA-256 token hashes and expire after
48 hours. Roles are `OWNER`, `ADMIN`, `RESERVATION_MANAGER`, `STAFF`, and
`CUSTOMER`; only owners and admins can manage administrator access. The initial
setup endpoint is available only when there are no administrator accounts and
`INITIAL_ADMIN_SETUP_SECRET` is configured. Existing customer and administrator
records are retained. Password-based accounts do not require app-level email
verification; Google sign-in requires a Google-verified email address.

### Deployment configuration

- **Railway API:** configure `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`,
  `WEB_APP_URL`, `ADMIN_APP_URL`, `ALLOWED_ORIGINS`, `GOOGLE_CLIENT_ID`,
  `INITIAL_ADMIN_SETUP_SECRET`, and the `SMTP_*`/`EMAIL_FROM` settings. Use the
  production Vercel origins exactly; keep secrets only in Railway variables.
- **Vercel web and admin:** set `NEXT_PUBLIC_API_URL` to the Railway API URL and
  `NEXT_PUBLIC_GOOGLE_CLIENT_ID` to the Google web client ID. The API URL is used
  by the app's server-side proxy; browser calls remain same-origin so session
  cookies are first-party. Register each production Vercel domain as an
  authorized JavaScript origin in Google Cloud.
- Production API cookies use `Secure` and `SameSite=None`; local development uses
  `SameSite=Lax`. The cookie is host-only and is set on the corresponding Vercel
  app by its API proxy, so `Domain` must not be configured manually.
- The API uses an in-memory rate-limit store. Configure a shared store before
  running multiple API replicas so limits remain consistent across instances.

The API starts listening only after MongoDB connects, and `/api/health` reports unhealthy
while the database is disconnected.

## Contributing

1. Fork and create a feature branch
2. Run `pnpm format && pnpm typecheck` before committing
3. Open a PR with a clear description and screenshots where relevant

## Acknowledgements

- Built with Next.js, Express, MongoDB, TypeScript, TurboRepo, and pnpm
- Logo provided via Google Drive (if it doesn’t display, ensure public access)

---

Questions or ideas? Feel free to open an issue or start a discussion.
