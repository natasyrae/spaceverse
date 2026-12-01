# Security notes

Implemented: bcrypt password hashing, HttpOnly SameSite session cookies, server-side validation, session expiry, ownership checks for cancellation, role column for authorization expansion, CORS allow-list configuration, database constraints, and no plaintext passwords.

Local limitations: the demo uses a local-only session secret and HTTP, has no CSRF token, no rate limiter, and the admin role is seeded but admin CRUD endpoints are not yet implemented. Do not expose this Compose configuration to the public internet without a production security review.
