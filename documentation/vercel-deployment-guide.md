# Vercel Deployment Guide

## 1. Deployment architecture

The project uses one Vercel project and two private Vercel Services:

- `frontend`: Vite React application at `/`
- `backend`: FastAPI ASGI application at `/api/*`

Top-level rewrites share one deployment domain. `/api/*` is routed before the frontend catch-all.

## 2. Frontend configuration

The frontend is rooted at `frontend/` and uses Vite. API requests use the centralized Axios client:

```text
VITE_API_BASE_URL=/api
```

The browser makes same-origin requests, so no backend hostname or secret is exposed.

For local Vite development, `VITE_DEV_API_TARGET` may point to the local FastAPI server:

```text
VITE_DEV_API_TARGET=http://127.0.0.1:8000
```

## 3. Backend configuration

The FastAPI entrypoint is `app.main:app`, relative to `backend/`. The main ASGI variable is `app` in `backend/app/main.py`.

Important routes:

- `/api/health`
- `/api/docs`
- `/api/openapi.json`
- `/api/redoc`
- `/api/auth/login`
- `/api/buyers`
- `/api/dashboard/summary`
- `/api/analytics/overview`

## 4. API routing

The root `vercel.json` routes `/api/(.*)` to the backend service and all other paths to the frontend service. The backend receives and handles the original `/api/...` path.

## 5. Database configuration

Local development defaults to SQLite through `sqlite:///./international_buyers.db`.

Production must use PostgreSQL. Set `DATABASE_URL` to a PostgreSQL URL in Vercel:

```text
postgresql://USER:PASSWORD@HOST:5432/DATABASE
```

The SQLAlchemy configuration also accepts `postgres://` URLs and normalizes them for `psycopg2`.

Production startup refuses to use SQLite when `VERCEL` or `ENVIRONMENT=production` is detected. Do not configure a SQLite database for Vercel production; the serverless filesystem is ephemeral.

## 6. Environment variables

Configure these in Vercel Dashboard:

**Project > Settings > Environment Variables**

Backend:

- `DATABASE_URL` - required in production
- `JWT_SECRET_KEY` - required in production
- `ACCESS_TOKEN_EXPIRE_MINUTES` - optional; defaults to 60
- `JWT_ALGORITHM` - optional; defaults to HS256
- `CORS_ORIGINS` - optional; same-origin deployments generally do not need CORS
- `DEMO_ACCOUNT_EMAIL` - optional; demo account email
- `DEMO_ACCOUNT_PASSWORD` - optional; demo account password
- `DEMO_ACCOUNT_NAME` - optional; demo account display name

Frontend:

- `VITE_API_BASE_URL=/api`

Never expose `DATABASE_URL` or `JWT_SECRET_KEY` as `VITE_*` variables.

## 7. Vercel import steps

1. Push the repository to GitHub.
2. Open Vercel Dashboard and select **Add New Project**.
3. Import `suvarnaramdin/international-buyer-dashboard`.
4. Keep the repository root as the project root.
5. Confirm that `vercel.json` is detected.
6. Add the environment variables above.
7. Deploy.

## 8. Deployment instructions

Install Vercel CLI:

```powershell
npm install -g vercel
```

Login and preview the combined project:

```powershell
vercel login
vercel dev
```

Deploy a preview:

```powershell
vercel
```

Deploy to production:

```powershell
vercel --prod
```

## 9. Testing URLs

After a successful deployment:

- `/` - React dashboard
- `/api/health`
- `/api/docs`
- `/api/openapi.json`
- `/api/auth/login`
- `/api/dashboard/summary`
- `/api/dashboard/charts`
- `/api/buyers`
- `/api/discovery/search`
- `/api/integrations`
- `/api/analytics/overview`

## 10. Troubleshooting

- **Database connection failure:** verify `DATABASE_URL`, network access, and PostgreSQL SSL requirements.
- **JWT errors:** configure the same `JWT_SECRET_KEY` for every deployment environment.
- **Frontend API 404:** verify `/api` rewrite is the first rewrite and `VITE_API_BASE_URL=/api`.
- **Python import failure:** verify `backend/requirements.txt` and the `app.main:app` entrypoint.
- **CORS errors:** same-origin `/api` requests should not need CORS; configure local origins only if cross-origin development is used.

## 11. Production limitations

- A real PostgreSQL database must be configured.
- A real external buyer provider must provide authorized credentials and an implemented provider adapter.
- Outreach is tracked in the database and does not send real email.
- Email syntax validation does not prove mailbox deliverability.
- The demo integration is simulated and must not be presented as live buyer discovery.

## 12. Local verification performed

- Frontend production build passed.
- FastAPI app import passed.
- `/api/health` passed through the Vite same-origin proxy.
- `/api/docs` passed through the Vite same-origin proxy.
- Dashboard summary and demo login passed through `/api`.
- Production SQLite fallback guard passed: a production-style import without `DATABASE_URL` was rejected.
- Vercel CLI 69.12.0 recognized both `frontend` and `backend` services.
- Latest-CLI `vercel dev --local` could not complete symlink creation in this Windows environment because of an `EPERM` cache/symlink restriction.

No production deployment or public Vercel URL was created during this configuration work.
