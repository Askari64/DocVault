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

- [ ] Rate-limit filename searches per user within each organization using Redis. Leave ordinary listing requests unaffected.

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
- [] Ensure Postgres and S3 are in sync when user uploads/deletes a file in case a service fails. Ensure there are no ghost files.
- [] Add Version Control
- [] Change bucket CORS policy later to live frontend url
- [] Add document deletion when organization is deleted
