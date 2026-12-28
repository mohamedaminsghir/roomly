# Roomly — Meeting Room Booking Platform

**Roomly** is a complete, production-grade meeting room management platform for organizations: employees book rooms, secretaries approve or reject requests, and administrators manage users, sites, rooms and settings — with real-time conflict detection, in-app notifications, post-meeting ratings and a bilingual French/Arabic interface (full RTL).

> Fork-friendly, portfolio-ready rewrite of a legacy vanilla-JS/MySQL app — rebuilt from scratch with a modern stack.

## Tech stack (2026 standards)

| Layer | Technology |
| --- | --- |
| Framework | **Next.js 15 (App Router)** + React 19, TypeScript strict |
| Styling | Tailwind CSS (design system, light/dark, RTL logical properties) |
| Database | SQLite via **Prisma ORM** (zero-install; switch to MySQL/PostgreSQL by changing one env var) |
| Auth | JWT sessions (jose) in httpOnly cookies + bcryptjs hashing + RBAC middleware |
| Validation | Zod schemas on every server action |
| i18n | Cookie-based FR/AR dictionaries, server-rendered (no client bundle cost) |
| Charts | Hand-built dependency-free SVG charts |

## Quick start

```bash
npm install        # install dependencies
npx prisma db push # create the SQLite database
npm run seed       # default accounts + demo data
npm run build      # production build
npm run start      # → http://localhost:3000
```

Windows users: run **`install.bat`** once, then **`start.bat`** — that's all.

### Default accounts (created by the seed)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@roomly.local` | `Admin@2026` |
| Secretary | `secretary@roomly.local` | `Secret@2026` |
| Employee | `karim@roomly.local` | `Karim@2026` |

> Change these passwords from the profile page before any real use.

## Features

- **Auth & RBAC** — login with rate limiting (5 attempts → 10 min lock), bcrypt hashes, httpOnly signed sessions, role-based navigation and server-side guards (ADMIN / SECRETARY / EMPLOYEE).
- **Booking workflow** — request with title, purpose, participants (registered users), live availability check, server-side conflict re-validation, 24 h cancellation deadline, rejection motif.
- **Approval queue** — the assigned secretary decides; admins can decide anything; conflicts are re-checked at approval time.
- **Notifications** — in-app bell with unread badge (polling API), approve/reject/cancel notifications to requesters and participants.
- **Calendar** — monthly grid, per-room filter, day detail panel, status color legend.
- **Rooms & sites** — capacity, floor, equipment, assigned secretary, live "free/busy" status, per-room ratings.
- **Ratings** — 24 h after a meeting ends, participants can rate (stars + comment); admin moderation before public display.
- **Admin analytics** — KPI cards, bookings per room, users per department, 8-week trend (pure SVG).
- **User management** — create with generated username/password (shown once), edit, activate/deactivate, reset password, delete with last-admin protection.
- **Settings** — organization name, cancellation deadline, rating lock, max advance days, min booking duration.
- **FAQ & profile** — bilingual accordion, password change with current-password verification.
- **Security** — CSRF-safe server actions (origin-checked), Zod validation everywhere, parameterized Prisma queries, security headers, no secrets in code (`.env.example` provided), rate-limited login, XSS-safe rendering.

## Project structure

```
roomly/
├─ prisma/            # schema.prisma + seed.ts (default accounts & demo data)
├─ src/
│  ├─ actions/        # server actions (auth, bookings, admin, users, notifications)
│  ├─ app/            # routes: (auth)/login, (app)/*, api/*
│  ├─ components/     # ui kit, layout shell, domain components, SVG charts
│  ├─ lib/            # prisma, auth (session/guards/rate-limit), i18n FR+AR, services
│  └─ middleware.ts   # session guard + redirects
├─ install.bat        # Windows one-click setup
├─ start.bat          # Windows one-click run
└─ reset-database.bat # wipe & reseed
```

## Switching to MySQL / PostgreSQL

1. Change `DATABASE_URL` in `.env` (e.g. `mysql://user:pass@localhost:3306/roomly`).
2. Change `provider` in `prisma/schema.prisma` (`mysql` or `postgresql`).
3. `npx prisma db push && npm run seed`.

## Production notes

- Set a strong `AUTH_SECRET` (64+ hex chars) and never commit `.env`.
- `npm run build && npm run start` behind a reverse proxy (nginx) for real deployments.
- In-memory rate limiting suits single-instance deployments; use Redis for multi-instance.
- The demo accounts box on the login page is for evaluation — remove it in `src/app/(auth)/login/page.tsx` for production.

## License

MIT — free to use, adapt and showcase.
