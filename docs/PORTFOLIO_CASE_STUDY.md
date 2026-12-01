# SpaceVerse case study

SpaceVerse demonstrates a workspace booking vertical slice built as a real full-stack application: Next.js and React Three Fiber on the client, Go and PostgreSQL on the server, Docker Compose for local infrastructure, and Playwright for browser verification.

The strongest engineering feature is booking correctness. The API writes bookings to PostgreSQL and lets exclusion constraints reject overlapping room or seat intervals atomically. The browser then refreshes its calendar and listens for server-sent availability events.

Verified claim: the primary booking flow passed in Playwright. Unfinished features are explicitly listed in `docs/PROJECT_STATUS.md`.
