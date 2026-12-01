# API

Base URL: `http://localhost:8080`

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | no | API and database health |
| POST | `/api/auth/login` | no | Create a seven-day session |
| POST | `/api/auth/register` | no | Register a member |
| POST | `/api/auth/logout` | yes | Delete the current session |
| GET | `/api/me` | yes | Current user |
| GET | `/api/spaces` | yes | Active rooms and facilities |
| GET | `/api/bookings` | yes | Current user's active bookings |
| POST | `/api/bookings` | yes | Create a booking; returns 409 on conflict |
| DELETE | `/api/bookings/{id}` | yes | Cancel an owned booking |
| GET | `/api/events` | yes | SSE availability stream |
| GET | `/api/analytics/summary` | yes | Persisted reservation summary |

Booking creation expects `roomId`, `purpose`, `attendees`, `startAt`, and `endAt` as RFC3339 timestamps. `seatId` is optional.
