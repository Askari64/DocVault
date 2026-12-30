# How data moves through DocVault

[Architecture](ARCHITECTURE.md) · [Code walkthrough](CODE-WALKTHROUGH.md)

## Sign-in and workspace selection

1. Clerk redirects a successful sign-in or sign-up to `/documents`. The organization switcher sets the active organization.
2. On a protected route refresh, `App.jsx` waits for Clerk. While it waits, `ProtectedRoute` reads `docvault:isSignedIn` from session storage. A previous sign-in shows a static workspace preview. A previous sign-out shows the landing page. A missing or unreadable hint shows a verification message. The requested URL stays intact.
3. Once Clerk confirms the session, the route mounts the real page or redirects a signed-out visitor to `/`. The preview never mounts document queries or file actions.
4. Each query or mutation obtains a Clerk token. The API wrapper sends it as `Authorization: Bearer <token>` to Express. The server reads identity and organization from the verified session. Without an organization, the list prompts the user to select one and skips the query.

## Listing documents

Both routes render `DocumentList`. The `mine` prop determines whether Prisma also filters by the signed-in uploader. The following example uses My Files.

```mermaid
sequenceDiagram
    participant UI as DocumentList
    participant Q as TanStack Query
    participant API as Express
    participant DB as PostgreSQL
    UI->>Q: My Files, 20 rows, no cursor
    alt Cached page is fresh
        Q-->>UI: Return the cached page
    else Page needs fetching
        Q->>API: GET /api/documents?mine=true&limit=20
        API->>DB: Filter by orgId and uploaderId, take up to 21
        DB-->>API: Rows ordered by createdAt DESC, id DESC
        API-->>Q: data and pagination
        Q-->>UI: Render up to 20 files and navigation
    end
```

### Moving from page 1 to page 2

Suppose an organization has 500 files and the caller uploaded 23. The database filters to those 23 **before** applying the page size.

1. Prisma returns 21 rows. The extra row tells the controller that another page exists. It removes row 21 and encodes the timestamp and ID of **row 20** as `nextCursor`.
2. Next adds that cursor to the browser's history. The next request keeps `mine=true&limit=20` and adds `cursor=<nextCursor>`.
3. Prisma selects older rows, plus rows with the same timestamp and a smaller ID. The boundary values still work if row 20 has been deleted.
4. Rows 21 through 23 appear on page 2. The response has `hasNextPage: false` and `nextCursor: null`. Previous removes the latest cursor and reuses the first page if it is still fresh.

The page number is the length of the cursor history, which starts at `[null]`. Changing the size to 20, 50 or 100 resets the history. Switching organization, user or view remounts the list at its default size of 20. No total count is requested.

### Searching filenames

After 300 ms without typing, the list applies the trimmed search term and resets to page 1 at the current page size. Clearing the field removes the filter immediately. The browser cancels obsolete fetches. Prisma matches the term anywhere in the filename, ignoring case, alongside the organization and optional uploader filters before pagination.

### Which page is cached?

| View | TanStack Query key |
| --- | --- |
| Documents | `["documents", orgId, "all", search, limit, cursor]` |
| My Files | `["documents", orgId, "mine", userId, search, limit, cursor]` |

Successful uploads and deletions invalidate the `["documents"]` prefix. This marks matching pages stale across both views and refetches active queries. If a later page comes back empty after deletion, the list steps back until it finds files or reaches page 1.

## Upload

```mermaid
sequenceDiagram
    participant Web as Browser
    participant API as Express
    participant S3 as Amazon S3
    participant DB as PostgreSQL
    Web->>API: POST /api/S3FileAccess/upload-url with filename and contentType
    API-->>Web: Signed POST URL, form fields and s3Key
    Web->>S3: Multipart POST with signed fields, then file
    S3-->>Web: Upload succeeded
    Web->>API: POST /api/documents with name, s3Key, size and mimeType
    API->>DB: Insert Document with Clerk orgId and uploaderId
    DB-->>API: Created row
    API-->>Web: 201 with message and document
    Web->>Web: Invalidate document pages and navigate to /documents
```

S3 enforces the POST policy, including a 10 MiB maximum and a content-type prefix condition. The metadata endpoint checks required fields and the organization prefix. It does not look up the uploaded object. If the tab closes after S3 accepts the file, the object can exist without a visible document. A zero-byte file can also pass the S3 size condition and fail the metadata check because the controller rejects a size of zero.

## Download

1. The table supplies the selected row's `s3Key` and original `name` to `useDocumentDownload`.
2. The browser sends `POST /api/S3FileAccess/download-url` with the key. Express checks its organization prefix and signs a GET request without querying PostgreSQL.
3. The browser fetches `downloadUrl` directly from S3. It turns the response into a Blob, triggers a download with the original filename, then revokes the temporary browser URL.

A successful signing response does not guarantee the object exists. If the second request fails, inspect the S3 response and bucket CORS settings.

## Delete

```mermaid
sequenceDiagram
    participant Web as Browser
    participant API as Express
    participant DB as PostgreSQL
    participant S3 as Amazon S3
    Web->>API: POST /api/S3FileAccess/delete-file with s3Key
    API->>DB: Look up uploader by s3Key
    DB-->>API: Document
    API->>S3: DeleteObject after authorization
    S3-->>API: Success
    API-->>Web: 200
    Web->>API: DELETE /api/documents/:id
    API->>DB: Find row by id
    DB-->>API: Document
    API->>DB: Delete row after authorization
    API-->>Web: 200
    Web->>Web: Invalidate document pages
```

The first request checks the organization prefix. The second compares the row's `orgId` with the session. Both check the uploader or admin role. Keeping the row until the S3 request succeeds lets the first handler check ownership. If the second request fails, the document can still appear in the list after its contents have been removed.
