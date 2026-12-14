# Objection News – setup and deployment

## Stack
- Frontend: React + Vite
- Backend: Node.js + Express
- Database and storage: Supabase (PostgreSQL + Storage)
- Authentication: JWT

## 1. Configure Supabase
1. Create or open your Supabase project.
2. Open SQL Editor and run `backend/sql/schema.sql`.
3. If migrating an older database, review `backend/sql/migration_roles.sql` and run it only when appropriate.
4. Create the required Storage buckets (`article-images` and `article-videos`) or adjust the backend environment variables to match your bucket names.

## 2. Configure the backend
1. Copy `backend/.env.example` to `backend/.env`.
2. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` using the Supabase Dashboard. Use a server-side secret/service-role key only in the backend.
3. Generate a unique `JWT_SECRET` (example: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`).
4. Set `FRONTEND_URL` and `CLIENT_URL` to your frontend origin. For multiple origins, use comma-separated URLs.
5. Install and run: `cd backend && npm ci && npm start`.

## 3. Optional first Super Admin
Set `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD` in `backend/.env`. Use a unique password of at least 12 characters. Then run `npm run seed:admin` from `backend`. This setup is non-destructive: it does not delete users, articles, or other database records, and it will not overwrite an existing account.

## 4. Configure the frontend
1. Copy `frontend/.env.example` to `frontend/.env`.
2. Set `VITE_API_URL` to your backend API base URL, e.g. `https://api.your-domain.com/api`. This value is public. Never put Supabase secret keys, JWT secrets, database passwords, or other private credentials in any `VITE_` variable.
3. Install and build: `cd frontend && npm ci && npm run build`.

## 5. Deployment
- Deploy the frontend as a Vite static site. Set the build command to `npm ci && npm run build` and publish directory to `dist`. Configure SPA fallback/rewrite to `/index.html` if client-side routes need it.
- Deploy the backend as a Node service. Set the start command to `npm start` and add backend environment variables in the hosting dashboard. Do not upload `.env` files.
- Set CORS origins to the exact frontend domain(s). Use HTTPS.
- Configure the domain, storage policies, backups, monitoring, and email provider before public launch.

## Security notes
- `.env` files are intentionally excluded from this distribution. Create them locally from the example files.
- Never commit `.env` files or share them in ZIP archives.
- If a secret was ever shared or included in an uploaded archive, rotate it in the provider dashboard; deleting the file does not invalidate the old credential.
- Do not run destructive seed scripts against production. The included admin bootstrap does not wipe data.
- Review Supabase Row Level Security policies and test all roles before launch.
