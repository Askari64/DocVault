# DocVault code walkthrough

[Architecture](ARCHITECTURE.md) · [Request flows](DATAFLOW.md) · [Local setup](readme.md)

Start with the user action you want to change. Each row follows a call from the page through a hook and [documentService.js](frontend/src/services/documentService.js) to its Express handler.

| Action | Page and hook | Service methods in order | Controller functions in order |
| --- | --- | --- | --- |
| List either view | [DocumentList](frontend/src/pages/DocumentList.jsx) → [useDocuments](frontend/src/hooks/useDocuments.js) | `getDocuments` | `listDocuments` |
| Upload | [Uploader](frontend/src/pages/Uploader.jsx) → [useDocumentUpload](frontend/src/hooks/useDocumentUpload.js) | `getUploadTicket` → `uploadToS3` → `saveDocumentRecord` | `generateUploadUrl` → browser POST to S3 → `saveDocument` |
| Download | DocumentList → [useDocumentDownload](frontend/src/hooks/useDocumentDownload.js) | `downloadDocument` | `generateDownloadUrl` → browser GET from S3 |
| Delete | DocumentList → [useDocumentDelete](frontend/src/hooks/useDocumentDelete.js) | `deleteFromS3` → `deleteFromDatabase` | `deleteS3File` → `deleteDocument` |

## Frontend entry points

Paths in this section are relative to [frontend/src](frontend/src). The `@/` alias points here.

| File | Responsibility |
| --- | --- |
| [main.jsx](frontend/src/main.jsx) | Creates the query client and mounts the router, error boundary, Clerk provider and app. Sets sign-in and sign-out redirects |
| [App.jsx](frontend/src/App.jsx) | Defines routes, records confirmed sign-in state and renders the navbar and toast container |
| [components/Navbar.jsx](frontend/src/components/Navbar.jsx) | Shows links for the current session. [AuthGroup](frontend/src/components/AuthGroup.jsx) renders Clerk controls and the organization switcher |
| [utils/ProtectedRoutes.jsx](frontend/src/utils/ProtectedRoutes.jsx) | Mounts protected pages only after Clerk confirms sign-in. [signedInCache.js](frontend/src/utils/signedInCache.js) reads and writes the preview hint |
| [services/documentService.js](frontend/src/services/documentService.js) | Builds endpoint paths, query parameters and JSON bodies. Uses multipart form data for the direct S3 upload |
| [utils/api.js](frontend/src/utils/api.js) | Prepends the API base URL, attaches the Bearer token, parses JSON and throws errors for failed responses |

The public route `/` renders [LandingPage](frontend/src/pages/LandingPage.jsx). The protected routes are `/documents`, `/my-files` and `/upload`. Unmatched paths render [NotFound](frontend/src/pages/NotFound.jsx).

### Trace the My Files filter

1. `App.jsx` passes `<DocumentList mine />` for `/my-files`. The same component defaults `mine` to false for `/documents`.
2. `DocumentList` keys its inner `DocumentPage` by organization, user and view. That component owns the search field, page size and cursor history. It passes `{ mine, search, limit, cursor }` to `useDocuments`.
3. The hook builds a page-specific cache key. When a fetch is needed, it gets the Clerk token and calls `getDocuments`. The hook returns the full API response so the table can read both `data` and `pagination`.
4. The service uses `URLSearchParams` to send the limit, optional cursor and `mine=true` for personal uploads. No user ID travels in the query string.
5. In [DocumentController.js](backend/src/controllers/DocumentController.js), `listDocuments` compares the query parameter with the string `"true"`. It adds `auth.userId` to the Prisma filter as `uploaderId` alongside `auth.orgId`.
6. [documentCursor.js](backend/src/helpers/documentCursor.js) encodes the last visible row's ISO timestamp and UUID as a Base64URL string. Decoding validates the date, UUID and exact encoding. The controller applies the [cursor boundary](DATAFLOW.md#moving-from-page-1-to-page-2) inside `findMany`.

## Backend startup and routing

[server.js](backend/src/server.js) imports both routers and starts Express on `PORT` (default 5000). Three modules supply shared clients.

- [redisClient.js](backend/src/config/redisClient.js) requires `REDIS_URL` and awaits the Redis connection during module loading.
- [db.js](backend/src/config/db.js) exports the Prisma client and connection helpers. The server starts a `SELECT 1` check without awaiting it. A failed check exits the process. The root route's `Server running` response alone does not confirm database readiness.
- [s3ClientInstance.js](backend/src/config/s3ClientInstance.js) configures the AWS client used for signing requests and deleting objects.

Requests pass through CORS, JSON and URL-encoded body parsers, then `clerkMiddleware()`. The middleware attaches authentication state. The router or controller checks that state with `getAuth(req)`.

### Document routes

[DocumentRoutes.js](backend/src/routes/DocumentRoutes.js) maps these requests to [DocumentController.js](backend/src/controllers/DocumentController.js). Each handler checks the user and organization before accessing Prisma.

| Request | Handler and input | Success |
| --- | --- | --- |
| `GET /api/documents` | `listDocuments` accepts optional `search` (one filename fragment up to 100 characters), `mine` (true or false), `limit` (20 by default, 50 or 100) and `cursor` | 200 with `status`, `data` and `pagination` containing `limit`, `hasNextPage` and `nextCursor` |
| `POST /api/documents` | `saveDocument` checks `name`, `s3Key`, `size` and `mimeType`, validates the key prefix and calls `create` | 201 with `message` and `document` |
| `DELETE /api/documents/:id` | `deleteDocument` calls `findUnique` by ID, checks the row's organization and delete permission, then calls `delete` | 200 with `message` |

### S3 routes

[S3FileAccessRoutes.js](backend/src/routes/S3FileAccessRoutes.js) maps these requests to [S3FileAccessController.js](backend/src/controllers/S3FileAccessController.js).

| Request | Handler and input | Success |
| --- | --- | --- |
| `POST /api/S3FileAccess/upload-url` | `generateUploadUrl` uses `filename` and `contentType` to create a presigned POST | 200 with `url`, `fields` and `s3Key` |
| `POST /api/S3FileAccess/download-url` | `generateDownloadUrl` checks the `s3Key` prefix and signs a `GetObjectCommand` | 200 with `downloadUrl` |
| `POST /api/S3FileAccess/delete-file` | `deleteS3File` checks the prefix, calls Prisma `findFirst` by `s3Key` to check ownership, then sends `DeleteObjectCommand` | 200 with `message` |

The two presign routes run [requireAuthAndOrg](backend/src/middlewares/authGuard.js) **before** the [user and organization limiters](backend/src/middlewares/rateLimiter.js). This gives the [Redis key generators](backend/src/helpers/userKeyGenerartor.js) both IDs. The delete route goes straight to its controller.

### Where to look when a request fails

| Symptom | First check |
| --- | --- |
| 400 | Request fields or the list controller's limit, mine and cursor validation |
| 401 or 403 | Clerk session, active organization, storage prefix and delete permissions |
| 404 during deletion | The row lookup by key or ID |
| 429 | [Rate limit handler](backend/src/helpers/rateLimiterHandler.js) and [hourly limits](ARCHITECTURE.md#rate-limits). The JSON body carries `status`, `code` and `message` |
| Signing succeeds but transfer fails | The browser's separate S3 request. Check expiry, upload policy and bucket CORS |
| 500 | The API process logs for the failing database, signing or storage operation |

## Focused tests

Run these from the repository root after installing dependencies. The tests use mocked services.

```sh
node --experimental-test-module-mocks --test backend/tests/documentPagination.test.js
cd frontend
node --test tests/protectedRoutes.test.js
npm run lint
```

[Pagination tests](backend/tests/documentPagination.test.js) check validation, page boundaries, timestamp ties and traversal of 500 files. [Route tests](frontend/tests/protectedRoutes.test.js) render the app with mocked Clerk state and seeded query data to check previews, access and pagination controls.
