# Local deployment

Requirements: Docker Desktop with Compose, or Node.js 22 for the frontend and a Go 1.22/PostgreSQL 16 environment for manual service work.

```powershell
docker compose up -d --build
```

Open `http://localhost:3000`. API health is `http://localhost:8080/health`. Stop services with `docker compose down`; `docker compose down -v` removes only the SpaceVerse local database volume and is intended for resetting demo data.
