from ..schemas.assessment import AssessmentInput, AssessmentResponse


def calculate_credit_score(data: AssessmentInput) -> AssessmentResponse:
    """
    DTI-based credit scoring. Score range: 300–850 (standard bureau range).
    """
    income = data.monthly_income
    expense = data.monthly_expense
    loans = data.existing_loans

    if income <= 0:
        return AssessmentResponse(
            credit_score=300,
            rating="Poor",
            risk_level="Very High Risk",
            funding_readiness="Not Ready",
            debt_to_income_ratio=1.0,
            savings_rate=0.0,
        )

    total_obligations = expense + loans
    dti = total_obligations / income
    savings_rate = max(0.0, (income - expense) / income)

    if dti <= 0.20:
        base_score = 820
    elif dti <= 0.30:
        base_score = 780
    elif dti <= 0.40:
        base_score = 720
    elif dti <= 0.50:
        base_score = 660
    elif dti <= 0.65:
        base_score = 580
    elif dti <= 0.80:
        base_score = 500
    else:
        base_score = 400

    savings_bonus = int(savings_rate * 50)
    credit_score = min(850, max(300, base_score + savings_bonus))

    if credit_score >= 800:
        rating = "Exceptional"
    elif credit_score >= 740:
        rating = "Very Good"
    elif credit_score >= 670:
        rating = "Good"
    elif credit_score >= 580:
        rating = "Fair"
    else:
        rating = "Poor"

    if dti <= 0.30:
        risk_level = "Low Risk"
    elif dti <= 0.50:
        risk_level = "Medium Risk"
    elif dti <= 0.70:
        risk_level = "High Risk"
    else:
        risk_level = "Very High Risk"

    if credit_score >= 740 and dti <= 0.40:
        funding_readiness = "Ready"
    elif credit_score >= 670 and dti <= 0.55:
        funding_readiness = "Conditionally Ready"
    else:
        funding_readiness = "Not Ready"

    return AssessmentResponse(
        credit_score=credit_score,
        rating=rating,
        risk_level=risk_level,
        funding_readiness=funding_readiness,
        debt_to_income_ratio=round(dti, 4),
        savings_rate=round(savings_rate, 4),
    )
