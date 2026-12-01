# SpaceVerse architecture

SpaceVerse is a local full-stack application with three Docker Compose services:

```mermaid
flowchart LR
  Browser[Next.js React browser] -->|REST + cookie| API[Go HTTP API]
  Browser -->|SSE availability| API
  API -->|pgx| DB[(PostgreSQL 16)]
  API --> Audit[Audit and notification tables]
```

The browser is a Next.js App Router application. The API owns authentication, authorization, validation, booking writes, conflict responses, analytics, and server-sent events. PostgreSQL is the source of truth. The 3D room viewer is a client-side React Three Fiber scene generated from room/seat data.

## Implemented decisions

- Secure-ish local sessions use an HttpOnly cookie backed by a `sessions` table.
- Booking intervals use PostgreSQL `tstzrange` exclusion constraints with `[)` semantics, so adjacent reservations are allowed and overlaps are rejected atomically.
- SSE publishes booking-created and booking-cancelled events to authorized dashboard clients.
- Docker Compose uses unique project name `spaceverse-local` and ports 3000, 8080, and 55432.
