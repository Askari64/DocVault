# Decisions

## Auth routing

- On protected routes, use the last confirmed `sessionStorage` flag to show a static workspace preview or the public landing page immediately. Keep the requested URL until Clerk resolves so a stale sign-out cannot lose a deep link.
- Only a confirmed Clerk sign-in mounts the protected pages, including their queries and actions. Confirmed sign-out replaces the URL with `/`. App records both outcomes on all routes. Missing, invalid or unreadable hints fall back to verification. Storage errors log a warning without changing access.
