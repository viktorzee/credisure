import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from ...core.database import get_db
from ...core.config import settings
from ...api.deps import get_current_user
from ...models.user import User
from ...models.assessment import UploadedDocument
from ...schemas.assessment import DocumentUploadResponse

router = APIRouter(prefix="/upload", tags=["File Upload"])

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


@router.post("/statement", response_model=DocumentUploadResponse)
async def upload_bank_statement(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted")

    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File exceeds 10 MB limit")

    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    unique_name = f"{uuid.uuid4().hex}_{file.filename}"
    file_path = os.path.join(settings.UPLOAD_DIR, unique_name)

    with open(file_path, "wb") as f:
        f.write(contents)

    doc = UploadedDocument(
        user_id=current_user.id,
        filename=unique_name,
        original_filename=file.filename,
        file_size=len(contents),
        file_type="application/pdf",
        storage_path=file_path,
        document_type="bank_statement",
        processing_status="uploaded",
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    return DocumentUploadResponse(
        id=doc.id,
        filename=doc.filename,
        original_filename=doc.original_filename,
        file_size=doc.file_size,
        document_type=doc.document_type,
        processing_status=doc.processing_status,
        message="Bank statement uploaded successfully. AI processing will begin shortly.",
        created_at=doc.created_at,
    )


@router.get("/documents")
def list_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    docs = db.query(UploadedDocument).filter(UploadedDocument.user_id == current_user.id).all()
    return [
        {
            "id": d.id,
            "original_filename": d.original_filename,
            "file_size": d.file_size,
            "document_type": d.document_type,
            "processing_status": d.processing_status,
            "created_at": d.created_at,
        }
        for d in docs
    ]
