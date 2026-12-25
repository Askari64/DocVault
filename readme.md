# DocVault

DocVault is a shared file vault for teams. Members sign in, choose an organization, and upload or download files. **Documents** shows the team's files. **My Files** shows the current member's uploads in that organization. The uploader or an organization admin can delete a file.

## Tech stack

| Layer | Tools |
| --- | --- |
| Web app | React 19, Vite 8, React Router, TanStack Query, Tailwind CSS, shadcn/ui |
| API | Node.js, Express 5, Clerk for authentication and organizations |
| Storage | PostgreSQL (Neon) with Prisma 7 for metadata, Amazon S3 for files |
| Rate limiting | Redis and express-rate-limit |

## Run locally

Use Node.js 22.12+ on the 22.x line and npm. Run the commands below from the repository root in two separate terminals.

### 1. Configure the services

- Create a development PostgreSQL database and start or provision Redis.
- Enable Organizations in Clerk. Use the same Clerk application for both servers.
- Use a private S3 bucket. Grant the backend identity `s3:PutObject`, `s3:GetObject`, and `s3:DeleteObject` on its objects. Allow browser `POST` and `GET` from `http://localhost:5173` in the bucket's CORS settings.

Create `backend/.env` before installing dependencies. The install script generates the Prisma client and needs the database configuration.

```dotenv
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
REDIS_URL=redis://localhost:6379
CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
AWS_REGION=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
S3_BUCKET_NAME=
PORT=5000
```

Create `frontend/.env` with the Clerk **publishable** key and the API base URL, including `/api`.

```dotenv
VITE_CLERK_PUBLISHABLE_KEY=
VITE_API_BASE_URL=http://localhost:5000/api
```

Fill in the placeholders. Keep both files out of version control.

### 2. Start the API

Use an empty development database or one already managed by these migrations. If it contains a `Document` table without Prisma migration history, [check the baseline](DECISION.md#prisma-migrations) before deploying.

```sh
cd backend
npm ci
npx prisma migrate deploy
npm run dev
```

Open [localhost:5000](http://localhost:5000). The API should respond with `Server running`.

### 3. Start the web app

```sh
cd frontend
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173), sign in, and select or create an organization. Upload a small file and check that it appears in both lists.

## Developer guides

[Architecture](ARCHITECTURE.md) · [Request and data flows](DATAFLOW.md) · [Code walkthrough](CODE-WALKTHROUGH.md)
