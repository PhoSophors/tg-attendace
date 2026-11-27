# Daily Attendance — Telegram Mini App

A clean, mobile-first **Telegram Mini App** for 1-tap GPS geofence attendance check-in and check-out, built with Next.js 16, React 19, Tailwind CSS v4, Magic UI, Leaflet, Drizzle ORM, and Neon Postgres.

> **Demo & Learning Project:** Built in my free time for learning and practice. Demo mode unlocks self-service location editing so anyone can freely test inside/outside check-in zones. In a real workplace or school, set `ALLOW_SELF_LOCATION_SETUP="false"` so only admins manage locations.

## Features

- **Zero-Login Telegram Identity**: Verifies Telegram Mini App `initData` HMAC-SHA256 signatures automatically (with an optional dev-only mock user for local browser testing).
- **Interactive Free Map Location Picker**: Defaults to live GPS or opens a full-screen Leaflet map (OpenStreetMap + Esri Street/Satellite fallback, zero API keys) with place search and live `20m` / `50m` / `100m` geofence circle preview.
- **1-Tap Animated GPS Check-In / Check-Out**:
  - Magic UI `ShimmerButton` + `Ripple` radar rings colored **green** when inside the zone and **red** when outside.
  - Enforces **Monday – Saturday, 8:00 AM – 6:00 PM** (`Asia/Phnom_Penh`, early arrival from 7:00 AM).
  - Late check-ins (> 8:00 AM) require a brief reason with 1-tap presets and tailored late notices.
- **Permanent Attendance History**: Dedicated `/history` page showing on-time/late stats and the exact check-in and check-out location snapshots stored in PostgreSQL — resetting an active location never deletes history.

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack, Cache Components) + React 19 + TypeScript
- **UI**: Tailwind CSS v4, shadcn/ui, Magic UI (`ShimmerButton`, `Ripple`), Lucide icons
- **Maps**: Leaflet + OpenStreetMap / Esri free live tiles + Nominatim search
- **Data & State**: TanStack Query v5, Server Actions + OOP Service/Controller/Route API layer, Zod v4
- **Database**: Neon Postgres + Drizzle ORM

## Getting Started

1. **Install dependencies**

```bash
pnpm install
```

2. **Configure environment variables**

```bash
cp .env.example .env.local
```

Fill in your Neon Postgres `DATABASE_URL` and `DATABASE_URL_UNPOOLED` (and `TELEGRAM_BOT_TOKEN` for Telegram Mini App verification).

3. **Run database migrations**

```bash
pnpm db:migrate
```

4. **Start the dev server**

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to preview locally.
