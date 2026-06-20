from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ...core.database import get_db
from ...api.deps import get_current_user
from ...models.user import User
from ...models.assessment import CreditAssessment
from ...schemas.assessment import AssessmentInput, AssessmentResponse
from ...services.credit_scoring import calculate_credit_score

router = APIRouter(prefix="/assessment", tags=["Credit Assessment"])


@router.post("", response_model=AssessmentResponse)
def create_assessment(
    data: AssessmentInput,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = calculate_credit_score(data)
    record = CreditAssessment(
        user_id=current_user.id,
        monthly_income=data.monthly_income,
        monthly_expense=data.monthly_expense,
        existing_loans=data.existing_loans,
        credit_score=result.credit_score,
        rating=result.rating,
        risk_level=result.risk_level,
        funding_readiness=result.funding_readiness,
        debt_to_income_ratio=result.debt_to_income_ratio,
        savings_rate=result.savings_rate,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    result.id = record.id
    result.created_at = record.created_at
    return result


@router.get("/history", response_model=list[AssessmentResponse])
def get_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(CreditAssessment).filter(CreditAssessment.user_id == current_user.id).all()


@router.get("/latest", response_model=AssessmentResponse)
def get_latest(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    record = (
        db.query(CreditAssessment)
        .filter(CreditAssessment.user_id == current_user.id)
        .order_by(CreditAssessment.id.desc())
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="No assessment found")
    return record
