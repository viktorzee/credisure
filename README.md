# CrediSure — Credit Intelligence Platform

> AI-powered credit assessment and funding readiness platform.
> Built with **Next.js 14**, **Redux Toolkit Query**, **FastAPI**, and **SQLAlchemy**.

---

## Tech Stack

| Layer      | Technology                                       |
|------------|--------------------------------------------------|
| Frontend   | Next.js 14, TypeScript, Tailwind CSS             |
| State Mgmt | Redux Toolkit + RTK Query                        |
| Forms      | React Hook Form + Zod                            |
| Backend    | Python 3.11, FastAPI, Pydantic v2                |
| ORM        | SQLAlchemy 2.0                                   |
| Auth       | JWT (python-jose), bcrypt (passlib)              |
| Database   | MySQL 8 (production) / SQLite (development)      |
| Storage    | Local filesystem (dev) / AWS S3 (production)     |
| Cloud      | AWS ECS Fargate, RDS, S3, CloudFront, Route 53  |

---

## Quick Start

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Copy and configure environment
setup env from example env

# Start the API server (uses SQLite by default)
uvicorn app.main:app --reload --port 8000
```

Swagger docs: http://localhost:8000/docs  
ReDoc: http://localhost:8000/redoc

### Frontend

```bash
cd frontend
npm install

# Configure environment
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local

npm run dev
```

App: http://localhost:3000

---

## API Reference

### Authentication

| Method | Endpoint        | Auth | Description          |
|--------|-----------------|------|----------------------|
| POST   | /auth/register  | No   | Create new account   |
| POST   | /auth/login     | No   | Login, returns JWT   |

**Register:**
```json
POST /auth/register
{
  "email": "user@example.com",
  "full_name": "John Doe",
  "password": "secret123",
  "phone_number": "+234 800 000 0000"
}
```

**Login:**
```json
POST /auth/login
{ "email": "user@example.com", "password": "secret123" }

// Response:
{
  "access_token": "eyJhbGci...",
  "token_type": "bearer",
  "user": { "id": 1, "email": "...", "full_name": "...", ... }
}
```

### Credit Assessment

| Method | Endpoint            | Auth | Description              |
|--------|---------------------|------|--------------------------|
| POST   | /assessment         | Yes  | Run credit assessment    |
| GET    | /assessment/latest  | Yes  | Fetch most recent result |
| GET    | /assessment/history | Yes  | All assessments for user |

**Request:**
```json
POST /assessment
Authorization: Bearer <token>
{
  "monthly_income": 500000,
  "monthly_expense": 250000,
  "existing_loans": 50000
}
```

**Response:**
```json
{
  "credit_score": 780,
  "rating": "Very Good",
  "risk_level": "Low Risk",
  "funding_readiness": "Ready",
  "debt_to_income_ratio": 0.6,
  "savings_rate": 0.5
}
```

### File Upload

| Method | Endpoint           | Auth | Description               |
|--------|--------------------|------|---------------------------|
| POST   | /upload/statement  | Yes  | Upload PDF bank statement |
| GET    | /upload/documents  | Yes  | List uploaded documents   |

---

## Credit Scoring Algorithm

The scoring engine uses a **Debt-to-Income (DTI)** model:

1. `DTI = (monthly_expense + existing_loans) / monthly_income`
2. `savings_rate = (monthly_income − monthly_expense) / monthly_income`
3. Base score derived from DTI bracket:

| DTI           | Base Score |
|---------------|------------|
| ≤ 20%         | 820        |
| 20–30%        | 780        |
| 30–40%        | 720        |
| 40–50%        | 660        |
| 50–65%        | 580        |
| 65–80%        | 500        |
| > 80%         | 400        |

4. Savings rate bonus: `+0 to +50 pts`
5. Final score clamped to **300–850**

| Score    | Rating      | Risk Level     |
|----------|-------------|----------------|
| 800–850  | Exceptional | Low Risk       |
| 740–799  | Very Good   | Low Risk       |
| 670–739  | Good        | Medium Risk    |
| 580–669  | Fair        | High Risk      |
| 300–579  | Poor        | Very High Risk |

---

## State Management (RTK Query)

All API interactions are managed through a single RTK Query `apiSlice` (`src/store/apiSlice.ts`):

```
apiSlice
├── useLoginMutation           → POST /auth/login
├── useRegisterMutation        → POST /auth/register
├── useCreateAssessmentMutation → POST /assessment  (invalidates "Assessment" tag)
├── useGetLatestAssessmentQuery → GET /assessment/latest  (tag: "Assessment")
├── useGetAssessmentHistoryQuery → GET /assessment/history
├── useUploadStatementMutation  → POST /upload/statement (invalidates "Documents" tag)
└── useGetDocumentsQuery        → GET /upload/documents  (tag: "Documents")
```

Cache invalidation is automatic: uploading a statement triggers a refetch of the documents list; running an assessment refetches the score — no manual `useEffect` polling needed.

---

## Database Schema

See [`docs/schema.sql`](docs/schema.sql) for the complete MySQL DDL.

**Tables and relationships:**

```
users (1)──(many) kyc_records
users (1)──(many) credit_assessments
users (1)──(many) uploaded_documents
users (1)──(many) loan_applications
users (1)──(many) businesses
loan_applications (many)──(optional 1) credit_assessments
```

---


### Bank Statement Processing Pipeline

```
PDF Upload
    │
    ▼
Text Extraction     pdfplumber / PyMuPDF (local, free)
    │
    ▼
Chunking            Split into pages / transaction blocks
    │
    ▼
LLM Extraction      Claude claude-sonnet-4-6 via Anthropic API
    │               Prompt: "Extract all transactions as JSON:
    │                         date, description, amount, debit/credit"
    ▼
Categorization      Few-shot prompt to classify each transaction:
    │               salary · rent · utilities · food · transport ·
    │               loan_repayment · savings · entertainment · other
    ▼
Risk Summary        "Given these categorized transactions, generate a
    │                credit risk summary with key observations"
    ▼
Store results       Update uploaded_documents.processing_status = 'processed'
                    Optionally seed credit_assessments with extracted data
```

### Design Decisions

**Why Prompt Engineering (not Fine-tuning)?**
- Transaction extraction is a structured extraction task — frontier models handle it zero-shot
- Fine-tuning requires thousands of labelled statements; prompt engineering works day one
- Prompts are transparent and auditable; fine-tuned weights are opaque

**Why Prompt Engineering (not RAG)?**
- Bank statements are uploaded directly — there is no external corpus to retrieve from
- A single statement fits in context; RAG adds latency and infra complexity without benefit

**Transaction Categorization approach:**
- 8–10 few-shot examples per category outperforms regex rules and generalizes to new banks
- Taxonomy designed to map directly to credit risk factors

**Cost Reduction:**
1. **Prompt caching** — Claude's system prompt cache cuts cost by ~90% on repeated calls
2. **Local extraction** — pdfplumber runs locally; only cleaned text (not raw PDF bytes) goes to the LLM
3. **Model tiering** — Haiku for extraction, Sonnet only for the final risk narrative
4. **Async batch processing** — non-urgent statements processed in off-peak queues via Celery/SQS

---

## Cloud Architecture (AWS)

```
Route 53 (DNS)
    │
    ▼
CloudFront CDN  ──────────────────────────────────┐
    │           (Next.js static assets, caching)   │
    ▼                                              │
S3 Bucket                                    ALB (Application Load Balancer)
(static export)                                    │
                                      ┌────────────▼────────────┐
                                      │   ECS Fargate Cluster    │
                                      │  ┌─────────┐ ┌────────┐ │
                                      │  │FastAPI  │ │FastAPI │ │
                                      │  │Task 1   │ │Task 2  │ │
                                      │  └────┬────┘ └───┬────┘ │
                                      └───────┼──────────┼──────┘
                                              │          │
                                   ┌──────────▼──────────▼──────┐
                                   │   RDS MySQL (Multi-AZ)      │
                                   │   Primary + Read Replica    │
                                   └─────────────────────────────┘
                                              │
                                   ┌──────────▼──────────────────┐
                                   │   S3 (Document Storage)      │
                                   │   SSE-S3 · versioning on     │
                                   └─────────────────────────────┘

Monitoring:  CloudWatch + X-Ray + SNS Alerts
Secrets:     AWS Secrets Manager
Security:    VPC + private subnets + Security Groups + WAF
Backups:     RDS automated daily, 7-day retention
```

**Security checklist:**
- [x] JWT short-lived tokens (30 min)
- [x] bcrypt password hashing (work factor 12)
- [x] CORS restricted to known origins
- [x] PDF-only uploads with 10 MB size limit
- [x] All secrets in environment variables / Secrets Manager
- [x] SQLAlchemy parameterized queries (no SQL concatenation)
- [x] HTTPS enforced via CloudFront / ALB

---

## Environment Variables

### Backend (`backend/.env`)

| Variable                    | Default                        | Description                   |
|-----------------------------|--------------------------------|-------------------------------|
| `DATABASE_URL`              | `sqlite:///./credisure.db`    | SQLAlchemy connection string  |
| `SECRET_KEY`                | *(required in prod)*          | JWT signing secret            |
| `ALGORITHM`                 | `HS256`                        | JWT algorithm                 |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30`                        | Token TTL in minutes          |
| `AWS_S3_BUCKET`             | `credisure-documents`          | S3 bucket for document storage|
| `UPLOAD_DIR`                | `./uploads`                    | Local upload directory (dev)  |

### Frontend (`frontend/.env.local`)

| Variable               | Description                |
|------------------------|----------------------------|
| `NEXT_PUBLIC_API_URL`  | FastAPI backend base URL   |
