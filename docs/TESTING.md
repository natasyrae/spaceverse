# Testing

Verified in this workspace:

- `npm.cmd run build` — Next.js production build and TypeScript validation passed.
- Docker Compose built the Go API and Next.js web image successfully.
- REST verification: demo login, PostgreSQL-backed spaces, booking creation, conflict `409`, and cancellation.
- `npx.cmd playwright test` — browser flow passed for login, room selection, 3D viewer visibility, booking, persisted calendar row, and cancellation.

The browser-control desktop pipe was unavailable, so visual inspection was performed by Playwright rather than manual shared-browser control.
