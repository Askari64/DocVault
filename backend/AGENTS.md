# Backend Rules

- Follow the existing modular structure (routes, controllers, services/middleware) inside `backend/`.
- Validate all incoming request payloads before hitting the database.
- **Database (NeonDB + Prisma):** Use Prisma ORM—no raw SQL string interpolation. Wrap multi-step writes in `$transaction`.
- **Auth & Isolation:** Use the existing auth middleware and scope database queries by tenant/organization ID where applicable.
- **AWS S3:** Use pre-signed URLs for file uploads and downloads; never proxy file bytes through Express.
- **Redis:** Prefix all Redis keys consistently and set TTLs where appropriate.
- **Errors:** Return consistent JSON error responses with proper HTTP status codes. Never swallow errors silently.
- Never hardcode secrets or credentials; always read from environment variables.