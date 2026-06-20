import enum
from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Enum, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..core.database import Base


class CreditAssessment(Base):
    __tablename__ = "credit_assessments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    monthly_income = Column(Float, nullable=False)
    monthly_expense = Column(Float, nullable=False)
    existing_loans = Column(Float, nullable=False)
    credit_score = Column(Integer, nullable=False)
    rating = Column(String(50), nullable=False)
    risk_level = Column(String(50), nullable=False)
    funding_readiness = Column(String(50), nullable=False)
    debt_to_income_ratio = Column(Float, nullable=False)
    savings_rate = Column(Float, nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="assessments")


class KYCRecord(Base):
    __tablename__ = "kyc_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    id_type = Column(String(50), nullable=False)
    id_number = Column(String(100), nullable=False)
    id_document_url = Column(String(500), nullable=True)
    address = Column(Text, nullable=True)
    date_of_birth = Column(String(20), nullable=True)
    verified_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="kyc_records")


class UploadedDocument(Base):
    __tablename__ = "uploaded_documents"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    filename = Column(String(255), nullable=False)
    original_filename = Column(String(255), nullable=False)
    file_size = Column(Integer, nullable=False)
    file_type = Column(String(50), nullable=False)
    storage_path = Column(String(500), nullable=False)
    s3_key = Column(String(500), nullable=True)
    document_type = Column(String(50), default="bank_statement")
    processing_status = Column(String(50), default="uploaded")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="documents")


class LoanApplication(Base):
    __tablename__ = "loan_applications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    assessment_id = Column(Integer, ForeignKey("credit_assessments.id"), nullable=True)
    loan_amount = Column(Float, nullable=False)
    loan_purpose = Column(String(255), nullable=False)
    loan_tenure_months = Column(Integer, nullable=False)
    status = Column(String(50), default="pending")
    interest_rate = Column(Float, nullable=True)
    approved_amount = Column(Float, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User", back_populates="loan_applications")


class Business(Base):
    __tablename__ = "businesses"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    business_name = Column(String(255), nullable=False)
    registration_number = Column(String(100), nullable=True)
    industry = Column(String(100), nullable=True)
    annual_revenue = Column(Float, nullable=True)
    years_in_operation = Column(Integer, nullable=True)
    address = Column(Text, nullable=True)
    website = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
