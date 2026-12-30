# 📝 Roadmap / TODO

## Frontend

- [x] Add Clerk
- [x] Setup Orgs / Multi-tenancy
- [x] Add Navbar
- [x] Add Upload Page
- [x] Add Upload functionality
- [x] Refactor Uploader with tanstackQuery hook
- [x] Add Listing of Org docs
- [x] Add Download functionality
- [x] Add Delete functionality
- [x] Add Protected Routes Utility
- [x] Add ScrollToTop Utility
- [x] Optimistic routing on refresh using a same-tab sign-in hint. Show a static workspace or public landing page immediately and gate protected data and actions on Clerk verification.
- [x] Add RBAC for deletion - Only Admin and Uploader can see delete button. 
- [x] Add My Files at `/my-files`. Prisma filters uploads by active organization and signed-in user.
- [x] Add cursor pagination to Documents and My Files with Previous, Next, and 20, 50, or 100 rows per page.
- [x] Search filenames in Documents and My Files with case-insensitive filtering before pagination.
- [x] Add Landing Page
- [x] Make the landing page, navigation, document lists and uploader responsive. Keep file actions visible on narrow screens.
- [x] Show public navigation and static account labels while Clerk loads. Enable account actions after verification.

## Backend

- [x] Add Clerk Middleware
- [x] Get Clerk API Key
- [x] Protect routes using getAuth()
- [x] Setup S3 bucket and policy
- [x] Setup IAM user
- [x] Setup AWS S3 presigned POST URL 
- [x] Implement Document saving in DB after upload
- [x] Setup AWS S3 presigned GET URL
- [x] List files from DB
- [x] Add object delete policy to IAM user
- [x] Build Delete object functionality
- [x] Authorization Check: Only Admin and Uploader can delete. 
- [] Add Version Control
- [] Add document deletion when organization is deleted

## Security audit

### High priority

- [ ] **SEC-01 — Verify uploads.** Bind each upload ticket to the authenticated user and organization. Confirm the S3 object exists and verify its size and metadata before saving the document.
- [ ] **SEC-02 — Keep PostgreSQL and S3 in sync.** Coordinate uploads and deletions in the backend. Recover from interrupted requests and partial failures without leaving orphaned objects or records pointing to missing files.

### Medium priority

- [ ] **SEC-03 — Authorize downloads.** Look up the document by ID and active organization in Prisma. Sign the stored S3 key only if the record exists. Keep the 120-second expiry.
- [ ] **SEC-04 — Enforce tenant isolation.** Include the authenticated organization ID in Prisma lookups and deletes, including the S3 deletion lookup by key. Retain the uploader-or-admin permission check.
- [ ] **SEC-05 — Extend Redis rate limiting.** Limit filename searches per user within each organization without affecting ordinary listings. Add separate limits for metadata saves and deletions.
- [ ] **SEC-06 — Validate files.** Enforce allowed file types and a nonzero size up to 10 MiB on the server. Verify file contents against the declared type and evaluate malware scanning before public deployment.
- [ ] **SEC-07 — Restrict debug output.** Remove `GET /protected` before production or return only the necessary fields instead of the full Clerk auth object.
- [ ] Add permanent backend tests for both delete endpoints covering uploaders, admins, other members, role changes, cross-organization requests and missing authentication or organization.

### Pre-deployment checks (unverified)

- [ ] Verify live Clerk roles and permissions, Neon schema and database privileges.
- [ ] Check S3 public access blocking, encryption and least-privilege IAM policies.
- [ ] Set bucket CORS to the live frontend origin and verify the API's allowed origins.
- [ ] Verify Redis authentication, TLS and production secret management.
