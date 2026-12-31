# International Buyer Discovery & Export Management System

A full-stack SaaS dashboard for discovering, organizing, validating, and tracking international buyers for Indian exporters.

## Technology

- Frontend: React, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide
- Backend: Python, FastAPI, Pydantic, SQLAlchemy
- Database: PostgreSQL (SQLite fallback for local development)
- Data: Pandas and OpenPyXL for CSV/XLSX import and export
- Auth: JWT and bcrypt

## Features

- Database-backed dashboard and charts
- Buyer discovery and buyer database CRUD
- Demo API integration clearly identified as simulated
- Manual research workspace
- CSV and Excel import/export
- Email syntax and duplicate validation
- Outreach history
- Database-backed analytics
- Responsive desktop/mobile layout

## Setup

### Backend

```powershell
cd backend
python -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

For PostgreSQL, set `DATABASE_URL` in `.env`. Without PostgreSQL configuration the backend uses `international_buyers.db` as a local SQLite fallback.

Swagger UI: http://127.0.0.1:8000/docs

### Frontend

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Open http://localhost:5173.

Create `frontend/.env` from `frontend/.env.example` for local same-origin API routing. Set `VITE_API_BASE_URL=/api`; Vite proxies `/api` to `VITE_DEV_API_TARGET`.

## Vercel deployment

The repository includes `vercel.json` for one Vercel project with separate `frontend` and `backend` services. The frontend is public at `/`; the FastAPI backend is public at `/api/*`.

Set `DATABASE_URL` and `JWT_SECRET_KEY` in Vercel environment variables. SQLite is allowed only for local development. See [Vercel Deployment Guide](documentation/vercel-deployment-guide.md).

## Demo account

Set `DEMO_ACCOUNT_EMAIL` and `DEMO_ACCOUNT_PASSWORD` in the backend environment to seed a demo account. These values must not be committed.

The 30 seeded buyer companies are fictional sample records. They must not be presented as real or verified businesses.

## Integrations

The API Integrations page includes a simulated provider. It does not contact an external service or claim to retrieve real buyer data. A real provider can be added through the backend integration adapter once legitimate credentials and an authorized API base URL are available.

## Limitations

- Email validation checks format and duplicates, not inbox deliverability.
- The application tracks outreach but does not send real email.
- The demo provider is simulated.
- PostgreSQL is preferred for deployment; SQLite is only a local fallback.
