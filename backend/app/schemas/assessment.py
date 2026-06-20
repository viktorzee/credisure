from pydantic import BaseModel, field_validator
from typing import Optional
from datetime import datetime


class AssessmentInput(BaseModel):
    monthly_income: float
    monthly_expense: float
    existing_loans: float

    @field_validator("monthly_income", "monthly_expense", "existing_loans")
    @classmethod
    def must_be_non_negative(cls, v: float) -> float:
        if v < 0:
            raise ValueError("Value must be non-negative")
        return v


class AssessmentResponse(BaseModel):
    credit_score: int
    rating: str
    risk_level: str
    funding_readiness: str
    debt_to_income_ratio: float
    savings_rate: float
    id: Optional[int] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class DocumentUploadResponse(BaseModel):
    id: int
    filename: str
    original_filename: str
    file_size: int
    document_type: str
    processing_status: str
    message: str
    created_at: datetime

    class Config:
        from_attributes = True
