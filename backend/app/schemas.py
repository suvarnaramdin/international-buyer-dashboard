from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field
from pydantic import field_validator

class BuyerIn(BaseModel):
    company_name: str = Field(min_length=1, max_length=255)
    contact_person: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    country: str
    city: Optional[str] = None
    industry: Optional[str] = None
    product_interest: Optional[str] = None
    discovery_source: str = "Manual Entry"
    verification_status: str = "Pending"
    buyer_status: str = "New"
    notes: Optional[str] = None

class BuyerOut(BuyerIn):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    model_config = {"from_attributes": True}

class RegisterIn(BaseModel):
    name: str
    email: EmailStr
    password: str = Field(min_length=8)

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class ResearchIn(BaseModel):
    company_name: str
    country: str
    website: Optional[str] = None
    contact_person: Optional[str] = None
    business_email: Optional[EmailStr] = None
    phone: Optional[str] = None
    product_category: Optional[str] = None
    industry: Optional[str] = None
    research_source: str
    notes: Optional[str] = None

class IntegrationIn(BaseModel):
    name: str
    provider: str
    base_url: Optional[str] = None
    status: str = "Not Configured"

class OutreachIn(BaseModel):
    buyer_id: int
    contact_email: Optional[EmailStr] = None
    subject: Optional[str] = None
    outreach_date: Optional[date] = None
    outreach_method: Optional[str] = None
    outreach_status: str = "Not Contacted"
    follow_up_date: Optional[date] = None
    notes: Optional[str] = None

    @field_validator("outreach_date", "follow_up_date", mode="before")
    @classmethod
    def empty_date_to_none(cls, value):
        return None if value == "" else value
