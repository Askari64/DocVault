# Decisions

## Product UI

- The homepage demo filters bundled sample files locally. It never queries a workspace or uses cached documents. Clerk determines when account actions become available.
- Share the shadcn theme across public and workspace pages. Use a local WebP illustration and CSS lighting effects to avoid continuous animation and extra runtime dependencies.

## Prisma migrations

- Split the existing schema into `0_init` and `20261225000000_document_pagination_indexes`. The development database already matched both, so we recorded them with `migrate resolve --applied` without replaying SQL. Use `prisma migrate deploy` on a new empty database to apply both in order.

## Document listing

- Search filenames with a case-insensitive Prisma substring filter before pagination. Escape pattern characters for literal matches. A 300 ms debounce reduces requests, but rare matches can still require scanning the organization’s files. Measure query times before adding a trigram index.

- My Files uses `GET /api/documents?mine=true`. Prisma filters by Clerk organization and uploader before pagination. The personal cache key includes both IDs and shares the documents prefix for upload and delete invalidation.
- Both lists sort by descending creation time and ID. The cursor stores both values so tied timestamps and deletion of the last visible file do not break navigation. Matching organization and uploader indexes support these reads at the cost of extra storage and write work.
- Fetch one extra row to detect the next page without a total count. Previous uses local cursor history, so users can step through pages but cannot jump to an arbitrary page. Cache each cursor and page size separately.

## Auth routing

- On protected routes, use the last confirmed `sessionStorage` flag to show a static workspace preview or the public landing page immediately. Keep the requested URL until Clerk resolves so a stale sign-out cannot lose a deep link.
- Only a confirmed Clerk sign-in mounts the protected pages, including their queries and actions. Confirmed sign-out replaces the URL with `/`. App records both outcomes on all routes. Missing, invalid or unreadable hints fall back to verification. Storage errors log a warning without changing access.
