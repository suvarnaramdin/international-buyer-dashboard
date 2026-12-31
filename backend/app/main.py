import os
import secrets
from datetime import datetime, timedelta
from io import BytesIO, StringIO
from typing import Optional

import bcrypt
import pandas as pd
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Query, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from jose import JWTError, jwt
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import func
from sqlalchemy.orm import Session

from .database import Base, engine, get_db
from .models import ApiIntegration, Buyer, OutreachRecord, ResearchRecord, SyncLog, User
from .schemas import BuyerIn, IntegrationIn, LoginIn, OutreachIn, RegisterIn, ResearchIn

load_dotenv()

Base.metadata.create_all(bind=engine)
app = FastAPI(
    title="International Buyer Discovery API",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
security = HTTPBearer()
JWT_SECRET = os.getenv("JWT_SECRET_KEY")
if not JWT_SECRET:
    if os.getenv("VERCEL") or os.getenv("ENVIRONMENT", "").lower() in {"production", "prod"}:
        raise RuntimeError("JWT_SECRET_KEY must be configured in production")
    JWT_SECRET = secrets.token_urlsafe(32)
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode(), password_hash.encode())

def create_token(email: str) -> str:
    expires = datetime.utcnow() + timedelta(minutes=int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60")))
    return jwt.encode({"sub": email, "exp": expires}, JWT_SECRET, algorithm=JWT_ALGORITHM)

def current_user(credentials: HTTPAuthorizationCredentials = Depends(security), db: Session = Depends(get_db)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        email = payload.get("sub")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


@app.on_event("startup")
def seed_demo_data():
    db = next(get_db())
    try:
        demo_email = os.getenv("DEMO_ACCOUNT_EMAIL")
        demo_password = os.getenv("DEMO_ACCOUNT_PASSWORD")
        if demo_email and demo_password and not db.query(User).filter(User.email == demo_email).first():
            db.add(User(
                name=os.getenv("DEMO_ACCOUNT_NAME", "Demo Exporter"),
                email=demo_email,
                password_hash=hash_password(demo_password),
            ))
        if not db.query(Buyer).first():
            countries = ["USA", "UK", "Canada", "Australia", "Germany", "France", "UAE", "Saudi Arabia", "Singapore", "Japan"]
            sources = ["API", "Google Search", "LinkedIn", "Business Directories", "Manual Entry"]
            industries = ["Retail", "Wholesale", "Import and Export", "Home Decor", "Wellness", "Distributors", "E-commerce"]
            statuses = ["New", "Pending", "Verified", "Contacted", "Interested", "Not Interested"]
            verifications = ["Pending", "Verified", "Rejected"]
            for i in range(1, 31):
                country = countries[(i - 1) % len(countries)]
                db.add(Buyer(
                    company_name=f"Sample Buyer Company {i:02d}",
                    contact_person=f"Sample Contact {i}",
                    email=f"buyer{i:02d}@example.demo",
                    phone=f"+1-555-010{i:03d}",
                    website=f"https://buyer{i:02d}.example.demo",
                    country=country,
                    city=["Springfield", "London", "Toronto", "Sydney", "Berlin", "Paris"][i % 6],
                    industry=industries[i % len(industries)],
                    product_interest=["Singing Bowls", "Handicrafts", "Textiles", "Home Decor"][i % 4],
                    discovery_source=sources[i % len(sources)],
                    verification_status=verifications[i % len(verifications)],
                    buyer_status=statuses[i % len(statuses)],
                    notes="Fictional demonstration record. Not a verified real buyer.",
                    sample_data="yes",
                ))
        if not db.query(ApiIntegration).first():
            db.add(ApiIntegration(name="Demo Buyer Data", provider="Simulated Provider", status="Demo Connected", total_records=30))
        db.commit()
    finally:
        db.close()


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "International Buyer Discovery API"}


@app.post("/api/auth/register")
def register(payload: RegisterIn, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=409, detail="Email is already registered")
    user = User(name=payload.name, email=str(payload.email), password_hash=hash_password(payload.password))
    db.add(user); db.commit(); db.refresh(user)
    return {"access_token": create_token(user.email), "token_type": "bearer", "user": {"id": user.id, "name": user.name, "email": user.email}}

@app.post("/api/auth/login")
def login(payload: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == str(payload.email)).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return {"access_token": create_token(user.email), "token_type": "bearer", "user": {"id": user.id, "name": user.name, "email": user.email}}

@app.get("/api/auth/me")
def me(user: User = Depends(current_user)):
    return {"id": user.id, "name": user.name, "email": user.email}


@app.get("/api/dashboard/summary")
def dashboard_summary(db: Session = Depends(get_db)):
    total = db.query(Buyer).count()
    verified = db.query(Buyer).filter(Buyer.verification_status == "Verified").count()
    pending = db.query(Buyer).filter(Buyer.verification_status == "Pending").count()
    countries = db.query(func.count(func.distinct(Buyer.country))).scalar()
    outreach = db.query(OutreachRecord).count()
    interested = db.query(Buyer).filter(Buyer.buyer_status == "Interested").count()
    return {"total_buyers": total, "verified_buyers": verified, "pending_verification": pending,
            "countries_covered": countries, "total_outreach": outreach, "interested_buyers": interested}

@app.get("/api/dashboard/charts")
def dashboard_charts(db: Session = Depends(get_db)):
    def grouped(column):
        rows = db.query(column, func.count(Buyer.id)).group_by(column).all()
        return [{"name": name or "Unknown", "value": count} for name, count in rows]
    growth = {}
    for buyer in db.query(Buyer.created_at).filter(Buyer.created_at.isnot(None)).all():
        created = buyer.created_at
        key = created.strftime("%Y-%m")
        growth[key] = growth.get(key, 0) + 1
    growth_rows = [
        {"name": month, "value": growth[month]}
        for month in sorted(growth)
    ]
    return {
        "buyers_by_country": grouped(Buyer.country),
        "discovery_sources": grouped(Buyer.discovery_source),
        "buyer_status": grouped(Buyer.buyer_status),
        "buyer_growth": growth_rows,
    }


@app.get("/api/buyers")
def list_buyers(
    page: int = Query(1, ge=1), page_size: int = Query(10, ge=1, le=100),
    search: Optional[str] = None, country: Optional[str] = None,
    status: Optional[str] = None, source: Optional[str] = None,
    sort: Optional[str] = "created_at", db: Session = Depends(get_db),
):
    query = db.query(Buyer)
    if search:
        like = f"%{search}%"
        query = query.filter((Buyer.company_name.ilike(like)) | (Buyer.email.ilike(like)))
    if country: query = query.filter(Buyer.country == country)
    if status: query = query.filter(Buyer.buyer_status == status)
    if source: query = query.filter(Buyer.discovery_source == source)
    total = query.count()
    allowed = {"company_name": Buyer.company_name, "country": Buyer.country, "created_at": Buyer.created_at}
    column = allowed.get(sort, Buyer.created_at)
    items = query.order_by(column.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {"items": items, "total": total, "page": page, "page_size": page_size}

@app.post("/api/buyers", status_code=201)
def create_buyer(payload: BuyerIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    if payload.email and db.query(Buyer).filter(Buyer.email == str(payload.email)).first():
        raise HTTPException(status_code=409, detail="A buyer with this email already exists")
    data = payload.model_dump()
    data["email"] = str(payload.email) if payload.email else None
    buyer = Buyer(**data)
    db.add(buyer); db.commit(); db.refresh(buyer)
    return buyer

@app.get("/api/buyers/{buyer_id}")
def get_buyer(buyer_id: int, db: Session = Depends(get_db)):
    buyer = db.query(Buyer).filter(Buyer.id == buyer_id).first()
    if not buyer: raise HTTPException(status_code=404, detail="Buyer not found")
    return buyer

@app.put("/api/buyers/{buyer_id}")
def update_buyer(buyer_id: int, payload: BuyerIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    buyer = db.query(Buyer).filter(Buyer.id == buyer_id).first()
    if not buyer: raise HTTPException(status_code=404, detail="Buyer not found")
    if payload.email:
        duplicate = db.query(Buyer).filter(Buyer.email == str(payload.email), Buyer.id != buyer_id).first()
        if duplicate: raise HTTPException(status_code=409, detail="A buyer with this email already exists")
    for key, value in payload.model_dump().items():
        setattr(buyer, key, str(value) if key == "email" and value else value)
    db.commit(); db.refresh(buyer)
    return buyer

@app.delete("/api/buyers/{buyer_id}", status_code=204)
def delete_buyer(buyer_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    buyer = db.query(Buyer).filter(Buyer.id == buyer_id).first()
    if not buyer: raise HTTPException(status_code=404, detail="Buyer not found")
    db.delete(buyer); db.commit()
    return None


@app.get("/api/discovery/search")
def discovery_search(product: Optional[str] = None, country: Optional[str] = None,
                     industry: Optional[str] = None, source: Optional[str] = None,
                     page: int = 1, db: Session = Depends(get_db)):
    query = db.query(Buyer)
    if product: query = query.filter(Buyer.product_interest.ilike(f"%{product}%"))
    if country: query = query.filter(Buyer.country == country)
    if industry: query = query.filter(Buyer.industry == industry)
    if source: query = query.filter(Buyer.discovery_source == source)
    total = query.count()
    return {"items": query.order_by(Buyer.created_at.desc()).offset((page - 1) * 12).limit(12).all(), "total": total}


@app.get("/api/research")
def list_research(search: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(ResearchRecord)
    if search:
        query = query.filter(ResearchRecord.company_name.ilike(f"%{search}%"))
    return {"items": query.order_by(ResearchRecord.created_at.desc()).all()}

@app.post("/api/research", status_code=201)
def create_research(payload: ResearchIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    data = payload.model_dump()
    data["business_email"] = str(payload.business_email) if payload.business_email else None
    record = ResearchRecord(**data)
    db.add(record); db.commit(); db.refresh(record)
    return record

@app.put("/api/research/{record_id}")
def update_research(record_id: int, payload: ResearchIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    record = db.query(ResearchRecord).filter(ResearchRecord.id == record_id).first()
    if not record: raise HTTPException(status_code=404, detail="Research record not found")
    for key, value in payload.model_dump().items():
        setattr(record, key, str(value) if key == "business_email" and value else value)
    db.commit(); db.refresh(record)
    return record

@app.delete("/api/research/{record_id}", status_code=204)
def delete_research(record_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    record = db.query(ResearchRecord).filter(ResearchRecord.id == record_id).first()
    if not record: raise HTTPException(status_code=404, detail="Research record not found")
    db.delete(record); db.commit()
    return None

@app.post("/api/research/{record_id}/save")
def save_research_to_buyers(record_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    record = db.query(ResearchRecord).filter(ResearchRecord.id == record_id).first()
    if not record: raise HTTPException(status_code=404, detail="Research record not found")
    if record.business_email and db.query(Buyer).filter(Buyer.email == record.business_email).first():
        raise HTTPException(status_code=409, detail="This buyer already exists")
    buyer = Buyer(
        company_name=record.company_name, country=record.country, website=record.website,
        contact_person=record.contact_person, email=record.business_email, phone=record.phone,
        product_interest=record.product_category, industry=record.industry,
        discovery_source=record.research_source, verification_status="Pending",
        buyer_status="New", notes=record.notes,
    )
    db.add(buyer); db.commit(); db.refresh(buyer)
    return buyer


@app.get("/api/integrations")
def list_integrations(db: Session = Depends(get_db)):
    return db.query(ApiIntegration).order_by(ApiIntegration.created_at.desc()).all()

@app.post("/api/integrations", status_code=201)
def create_integration(payload: IntegrationIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    integration = ApiIntegration(**payload.model_dump())
    db.add(integration); db.commit(); db.refresh(integration)
    return integration

@app.get("/api/integrations/logs")
def integration_logs(db: Session = Depends(get_db)):
    return db.query(SyncLog).order_by(SyncLog.created_at.desc()).limit(100).all()

@app.post("/api/integrations/{integration_id}/sync")
def sync_integration(integration_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    integration = db.query(ApiIntegration).filter(ApiIntegration.id == integration_id).first()
    if not integration: raise HTTPException(status_code=404, detail="Integration not found")
    if "demo" in (integration.provider + " " + integration.name).lower() or "simulat" in (integration.provider + " " + integration.name).lower():
        count = db.query(Buyer).count()
        integration.status = "Demo Synchronization"
        integration.last_sync = datetime.utcnow()
        integration.total_records = count
        db.add(SyncLog(integration_id=integration.id, status="Success", records_retrieved=count,
                       message="Simulated synchronization completed; no external API was contacted."))
        db.commit()
        return {"status": "success", "simulated": True, "records_retrieved": count}
    if not integration.base_url:
        raise HTTPException(status_code=400, detail="Provider base URL is not configured")
    raise HTTPException(status_code=501, detail="No external provider credentials or adapter are configured")


@app.post("/api/import/csv")
async def import_csv(file: UploadFile = File(...), db: Session = Depends(get_db), user: User = Depends(current_user)):
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="A CSV file is required")
    try:
        content = (await file.read()).decode("utf-8-sig")
        frame = pd.read_csv(StringIO(content))
    except (UnicodeDecodeError, pd.errors.ParserError, pd.errors.EmptyDataError):
        raise HTTPException(status_code=400, detail="The CSV file is empty or malformed")
    return preview_import(frame, db)

@app.post("/api/import/excel")
async def import_excel(file: UploadFile = File(...), db: Session = Depends(get_db), user: User = Depends(current_user)):
    if not file.filename.lower().endswith(".xlsx"):
        raise HTTPException(status_code=400, detail="An XLSX file is required")
    try:
        frame = pd.read_excel(BytesIO(await file.read()))
    except Exception:
        raise HTTPException(status_code=400, detail="The Excel file is empty or malformed")
    return preview_import(frame, db)

def preview_import(frame: pd.DataFrame, db: Session):
    required = {"company_name", "country"}
    missing = sorted(required - set(column.lower().strip().replace(" ", "_") for column in frame.columns))
    frame.columns = [column.lower().strip().replace(" ", "_") for column in frame.columns]
    if missing:
        raise HTTPException(
            status_code=400,
            detail=f"Missing required columns: {', '.join(missing)}",
        )
    preview, invalid, duplicates = [], [], []
    existing_emails = {
        str(email).strip().lower()
        for (email,) in db.query(Buyer.email).filter(Buyer.email.isnot(None)).all()
    }
    seen = set(existing_emails)
    for index, row in frame.iterrows():
        record = row.where(pd.notna(row), None).to_dict()
        email = str(record.get("email") or "").strip()
        errors = []
        if not record.get("company_name"): errors.append("Missing company name")
        if not record.get("country"): errors.append("Missing country")
        if email:
            if "@" not in email or "." not in email:
                errors.append("Invalid email format")
            elif email.lower() in seen:
                duplicates.append(index + 2)
                errors.append("Duplicate email")
        else:
            errors.append("Missing email")
        if errors:
            invalid.append({"row": index + 2, "data": record, "errors": errors})
        else:
            preview.append(record)
            if email: seen.add(email.lower())
    valid = [record for record in preview]
    for record in valid:
        existing = db.query(Buyer).filter(Buyer.email == record.get("email")).first() if record.get("email") else None
        if existing: continue
        db.add(Buyer(
            company_name=str(record["company_name"]),
            country=str(record["country"]),
            contact_person=record.get("contact_person"),
            email=record.get("email"),
            phone=str(record.get("phone")) if record.get("phone") else None,
            website=record.get("website"),
            city=record.get("city"),
            industry=record.get("industry"),
            product_interest=record.get("product_interest"),
            discovery_source=record.get("discovery_source") or "CSV Import",
            verification_status=record.get("verification_status") or "Pending",
            buyer_status=record.get("buyer_status") or "New",
            notes=record.get("notes"),
            sample_data="yes" if str(record.get("sample_data", "")).lower() == "yes" else "no",
        ))
    db.commit()
    return {"summary": {"valid": len(valid), "invalid": len(invalid), "duplicates": len(duplicates)},
            "preview": preview[:100], "invalid_rows": invalid[:100], "duplicate_rows": duplicates}


def buyer_frame(db: Session, country: Optional[str], status: Optional[str]):
    query = db.query(Buyer)
    if country: query = query.filter(Buyer.country == country)
    if status: query = query.filter(Buyer.buyer_status == status)
    rows = [{
        "buyer_id": b.id, "company_name": b.company_name, "contact_person": b.contact_person,
        "email": b.email, "phone": b.phone, "website": b.website, "country": b.country,
        "city": b.city, "industry": b.industry, "product_interest": b.product_interest,
        "discovery_source": b.discovery_source, "verification_status": b.verification_status,
        "buyer_status": b.buyer_status, "notes": b.notes,
        "created_date": b.created_at.isoformat() if b.created_at else None,
    } for b in query.order_by(Buyer.created_at.desc()).all()]
    return pd.DataFrame(rows)

@app.get("/api/export/csv")
def export_csv(country: Optional[str] = None, status: Optional[str] = None, db: Session = Depends(get_db)):
    data = buyer_frame(db, country, status).to_csv(index=False)
    return StreamingResponse(StringIO(data), media_type="text/csv",
                             headers={"Content-Disposition": "attachment; filename=buyers.csv"})

@app.get("/api/export/excel")
def export_excel(country: Optional[str] = None, status: Optional[str] = None, db: Session = Depends(get_db)):
    output = BytesIO()
    buyer_frame(db, country, status).to_excel(output, index=False, sheet_name="Buyers")
    output.seek(0)
    return StreamingResponse(output, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                             headers={"Content-Disposition": "attachment; filename=buyers.xlsx"})


@app.get("/api/outreach")
def list_outreach(buyer_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(OutreachRecord)
    if buyer_id: query = query.filter(OutreachRecord.buyer_id == buyer_id)
    return {"items": query.order_by(OutreachRecord.created_at.desc()).all()}

@app.post("/api/outreach", status_code=201)
def create_outreach(payload: OutreachIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    if not db.query(Buyer).filter(Buyer.id == payload.buyer_id).first():
        raise HTTPException(status_code=404, detail="Buyer not found")
    data = payload.model_dump()
    data["contact_email"] = str(payload.contact_email) if payload.contact_email else None
    record = OutreachRecord(**data)
    db.add(record); db.commit(); db.refresh(record)
    return record

@app.put("/api/outreach/{record_id}")
def update_outreach(record_id: int, payload: OutreachIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    record = db.query(OutreachRecord).filter(OutreachRecord.id == record_id).first()
    if not record: raise HTTPException(status_code=404, detail="Outreach record not found")
    for key, value in payload.model_dump().items():
        setattr(record, key, str(value) if key == "contact_email" and value else value)
    db.commit(); db.refresh(record)
    return record

@app.delete("/api/outreach/{record_id}", status_code=204)
def delete_outreach(record_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    record = db.query(OutreachRecord).filter(OutreachRecord.id == record_id).first()
    if not record: raise HTTPException(status_code=404, detail="Outreach record not found")
    db.delete(record); db.commit()
    return None


@app.get("/api/analytics/overview")
def analytics_overview(db: Session = Depends(get_db)):
    def grouped(column):
        rows = db.query(column, func.count(Buyer.id)).group_by(column).all()
        return [{"name": name or "Unknown", "value": count} for name, count in rows]
    outreach_status = db.query(OutreachRecord.outreach_status, func.count(OutreachRecord.id)).group_by(
        OutreachRecord.outreach_status).all()
    return {
        "by_country": grouped(Buyer.country),
        "by_industry": grouped(Buyer.industry),
        "by_product": grouped(Buyer.product_interest),
        "by_source": grouped(Buyer.discovery_source),
        "verification": grouped(Buyer.verification_status),
        "outreach": [{"name": status or "Unknown", "value": count} for status, count in outreach_status],
        "interested_count": db.query(Buyer).filter(Buyer.buyer_status == "Interested").count(),
    }
