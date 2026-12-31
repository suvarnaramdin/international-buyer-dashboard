from datetime import date, datetime
from sqlalchemy import Column, Date, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import relationship
from .database import Base


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class Buyer(Base):
    __tablename__ = "buyers"
    id = Column(Integer, primary_key=True)
    company_name = Column(String(255), nullable=False, index=True)
    contact_person = Column(String(120))
    email = Column(String(255), index=True)
    phone = Column(String(50))
    website = Column(String(255))
    country = Column(String(100), nullable=False, index=True)
    city = Column(String(100))
    industry = Column(String(100), index=True)
    product_interest = Column(String(150), index=True)
    discovery_source = Column(String(100), nullable=False)
    verification_status = Column(String(50), default="Pending", index=True)
    buyer_status = Column(String(50), default="New", index=True)
    notes = Column(Text)
    sample_data = Column(String(20), default="yes")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    __table_args__ = (UniqueConstraint("email", name="uq_buyers_email"),)
    outreach = relationship("OutreachRecord", back_populates="buyer", cascade="all, delete-orphan")


class ResearchRecord(Base):
    __tablename__ = "research_records"
    id = Column(Integer, primary_key=True)
    company_name = Column(String(255), nullable=False)
    country = Column(String(100), nullable=False)
    website = Column(String(255))
    contact_person = Column(String(120))
    business_email = Column(String(255), index=True)
    phone = Column(String(50))
    product_category = Column(String(150))
    industry = Column(String(100))
    research_source = Column(String(100), nullable=False)
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)


class ApiIntegration(Base):
    __tablename__ = "api_integrations"
    id = Column(Integer, primary_key=True)
    name = Column(String(255), nullable=False)
    provider = Column(String(255), nullable=False)
    base_url = Column(String(500))
    status = Column(String(50), default="Not Configured")
    last_sync = Column(DateTime)
    total_records = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)


class SyncLog(Base):
    __tablename__ = "sync_logs"
    id = Column(Integer, primary_key=True)
    integration_id = Column(Integer, ForeignKey("api_integrations.id", ondelete="CASCADE"))
    status = Column(String(50), nullable=False)
    records_retrieved = Column(Integer, default=0)
    message = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)


class OutreachRecord(Base):
    __tablename__ = "outreach_records"
    id = Column(Integer, primary_key=True)
    buyer_id = Column(Integer, ForeignKey("buyers.id", ondelete="CASCADE"), nullable=False)
    contact_email = Column(String(255))
    subject = Column(String(255))
    outreach_date = Column(Date)
    outreach_method = Column(String(100))
    outreach_status = Column(String(50), default="Not Contacted")
    follow_up_date = Column(Date)
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    buyer = relationship("Buyer", back_populates="outreach")
