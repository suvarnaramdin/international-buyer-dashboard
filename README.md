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

## Demo account

- Email: `demo@export.demo`
- Password: `Demo@123`

The 30 seeded buyer companies are fictional sample records. They must not be presented as real or verified businesses.

## Integrations

The API Integrations page includes a simulated provider. It does not contact an external service or claim to retrieve real buyer data. A real provider can be added through the backend integration adapter once legitimate credentials and an authorized API base URL are available.

## Limitations

- Email validation checks format and duplicates, not inbox deliverability.
- The application tracks outreach but does not send real email.
- The demo provider is simulated.
- PostgreSQL is preferred for deployment; SQLite is only a local fallback.
