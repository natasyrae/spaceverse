# SpaceVerse project status

## PASS

- Next.js + React + TypeScript frontend with responsive landing, login, dashboard, room cards, forms, loading/error states, and responsive navigation.
- Real Go API service with PostgreSQL via pgx, bcrypt login/register, HttpOnly sessions, current-user endpoint, spaces endpoint, bookings endpoint, cancellation, SSE availability events, and analytics summary.
- PostgreSQL migration with seeded demo users, building, floor, rooms, seats, notifications, favorites, audit logs, indexes, and exclusion constraints for overlapping bookings.
- React Three Fiber + Drei room viewer with orbit rotation, zoom, hover labels, procedural room geometry, plants, tables, chairs, lights, and available/occupied seat states.
- Docker Compose for database, API, and web with isolated project name and non-conflicting ports.
- Playwright browser test passed for login → dashboard → room selection → booking → calendar row → cancellation.
- Frontend production build and Go Docker compilation passed.

## PARTIAL

- Seat selection is wired to the booking request, but the demo room data currently exposes a small fixed seat set and does not yet load every seat dynamically from the API.
- SSE availability is implemented and dashboard clients refresh, but two-browser real-time verification is not yet automated.
- Analytics endpoint exists with reservation count and reserved hours; full heatmaps, CSV export, and rich charts are not yet implemented.
- Admin role is seeded, but complete admin CRUD, layout editor, user management, audit search, recurring reservations, check-in/out, and calendar export remain.

## NOT VERIFIED

- Manual shared-browser visual review (desktop native pipe unavailable in this session).
- Production deployment, rate limiting, CSRF hardening, and external identity providers.

## Run

```powershell
docker compose up -d --build
```

Website: `http://localhost:3000`  
Backend health: `http://localhost:8080/health`  
Demo member: `demo@spaceverse.local` / `password`  
Demo admin: `admin@spaceverse.local` / `password`
