# DocVault architecture

[Setup](readme.md) · [Request flows](DATAFLOW.md) · [Code walkthrough](CODE-WALKTHROUGH.md)

The active Clerk organization defines the workspace. Express authorizes requests and manages document metadata. The browser transfers file contents directly to S3 using short-lived permissions issued by Express.

```mermaid
flowchart LR
    Web["React app"] <-->|"Sign-in and active organization"| Clerk["Clerk"]
    Web -->|"JSON and Bearer token"| API["Express API"]
    API -->|"Clerk middleware verifies session"| Clerk
    API -->|"Prisma"| DB[("PostgreSQL")]
    API -->|"Rate counters"| Redis[("Redis")]
    API -->|"DeleteObject"| S3[("Private S3 bucket")]
    Web <-->|"Presigned upload and download"| S3
```

The Clerk connection represents session verification. Controllers read the verified request context with `getAuth(req)`. Generating a signed URL or POST policy uses the AWS SDK in the API process. The browser sends the resulting request to S3.

## Where state lives

| Owner | State | Lifetime or scope |
| --- | --- | --- |
| Clerk | Users, organizations, memberships and roles | The session selects one active organization |
| PostgreSQL | One `Document` row per saved upload | Shared by members of its organization |
| S3 | File contents | One object per unique `s3Key` |
| Redis | Presign request counters | Hourly, per organization and per user within that organization |
| TanStack Query | Document pages in browser memory | Fresh for 10 minutes unless invalidated. A reload clears the cache |
| React | Filename search, page size and cursor history | Local to the mounted list for a user, organization and view |
| Browser `sessionStorage` | Last confirmed sign-in state | Same-tab preview while Clerk loads |

## Database model

[Prisma schema](backend/prisma/schema.prisma) defines one application table, `Document`. Prisma also maintains migration history. There are no local user or organization tables. The two Clerk IDs are strings without database foreign keys.

| Column | Storage | Meaning |
| --- | --- | --- |
| `id` | Text primary key | Prisma generates a UUID. Used for row deletion and to break timestamp ties |
| `name` | Text | Original filename shown in the table and used on download |
| `s3Key` | Unique text | Full object key in the configured bucket |
| `size`, `mimeType` | Integer, text | Byte count and media type supplied by the browser |
| `orgId`, `uploaderId` | Text | Active organization and user from Clerk when the row was saved |
| `createdAt`, `updatedAt` | Timestamp with millisecond precision | Database creation time and Prisma-managed update time |

All columns are required. The UUID in `organizations/<orgId>/<uuid>-<filename>` is generated before the upload. Prisma generates the row ID separately when the metadata is saved.

### How the indexes match reads

| Index columns | Query |
| --- | --- |
| `id` (primary key) | Find a document by its row ID |
| `s3Key` (unique) | Find the uploader before deleting an object |
| `orgId` | Filter by organization |
| `orgId, createdAt, id` | Page through Documents in newest-first order |
| `orgId, uploaderId, createdAt, id` | Page through My Files with both IDs fixed |

The [baseline](backend/prisma/migrations/0_init/migration.sql) creates the table and first three indexes. The [pagination migration](backend/prisma/migrations/20261225000000_document_pagination_indexes/migration.sql) adds the two composite indexes. Their final columns match the sort order used by [cursor pagination](DATAFLOW.md#listing-documents).

[Prisma CLI configuration](backend/prisma.config.ts) points to the schema, migrations and database URL. At runtime, [db.js](backend/src/config/db.js) connects the generated Prisma client to PostgreSQL through a `pg.Pool` and the Prisma PostgreSQL adapter.

## Access rules

- **List and upload.** Members can view and upload files in the active organization. My Files narrows the list by uploader. Those files remain visible to other members in Documents.
- **Storage access.** The API builds upload keys using the verified organization. Saving metadata, signing a download and deleting an object each check the organization prefix. A signed request can be used by anyone who holds it during its 120-second lifetime.
- **Delete.** Both delete endpoints require the uploader or `org:admin`. The UI also shows Delete for `org:owner`. That role alone does not pass the backend check.
- **Organization removal.** Deleting a Clerk organization does not automatically remove its rows or S3 objects.

### Rate limits

Only the two routes that issue S3 permissions use Redis. Each request passes the user limiter first, then the organization limiter. These count requests for permissions, even if the browser never transfers the file.

| Presign route | Per user in one organization per hour | Per organization per hour |
| --- | ---: | ---: |
| `upload-url` | 20 | 500 |
| `download-url` | 50 | 250 |

## Consistency across stores

The browser coordinates separate writes to S3 and PostgreSQL. No transaction spans both services. An upload can leave an object without a row, and a delete can leave a row without an object. When debugging a mismatch, compare the stored `s3Key` with the bucket key. The [data flow guide](DATAFLOW.md) shows where each operation can stop.
