# SpaceVerse

SpaceVerse is a full-stack workspace booking application with a Next.js/React frontend, React Three Fiber room explorer, Go REST API, PostgreSQL persistence, session authentication, transactional booking constraints, and SSE availability updates.

Run the actual application with Docker Desktop:

```powershell
npm start
```

Then visit `http://localhost:3000`. API health is available at `http://localhost:8080/health`.

### Prerequisites

- Docker Desktop with Compose support
- Node.js 18 or newer for the local test command

Stop the stack when you are done with:

```powershell
npm run down
```

## Quick checks

Run the frontend unit tests with:

```powershell
npm test
```

The primary source directories are `frontend/`, `backend/`, and `db/migrations/`. See [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) for evidence-backed scope and remaining work.
