# Database

The migration at `db/migrations/001_schema.sql` creates users, sessions, buildings, floors, rooms, seats, bookings, notifications, favorites, and audit logs.

Booking integrity is enforced by two PostgreSQL GiST exclusion constraints over generated `tstzrange` values: one for room reservations and one for seat reservations. Active statuses are `CONFIRMED` and `CHECKED_IN`; cancelled rows remain for history but no longer block time.

Seed accounts:

- `demo@spaceverse.local` / `password` — MEMBER
- `admin@spaceverse.local` / `password` — ADMIN
