from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from pathlib import Path
from app.database.connection import get_db
from app.database.models import Evidence, IncidentReport
from app.services.exif_stripper import strip_exif_metadata
from app.core.config import settings

router = APIRouter(prefix="/evidence", tags=["Evidence & Metadata Sanitization"])

@router.post("/upload")
async def upload_and_sanitize_evidence(
    file: UploadFile = File(...),
    report_id: int = Form(default=0),
    db: Session = Depends(get_db)
):
    """
    Sanitizes uploaded image file by stripping all EXIF tags, GPS metadata,
    and camera/hardware signatures immediately upon receipt.
    """
    if not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only image files (.jpg, .png, .webp) are accepted for evidence."
        )

    file_bytes = await file.read()
    if len(file_bytes) > settings.MAX_FILE_SIZE_MB * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File exceeds maximum allowed size ({settings.MAX_FILE_SIZE_MB}MB)"
        )

    sanitized_filename, file_path, meta_summary = strip_exif_metadata(
        file_bytes=file_bytes,
        original_filename=file.filename or "uploaded_evidence.jpg"
    )

    evidence = Evidence(
        report_id=report_id,
        file_name=sanitized_filename,
        file_path=file_path,
        file_type=file.content_type,
        file_size_kb=len(file_bytes) // 1024,
        exif_stripped=True,
        metadata_summary=meta_summary["details"]
    )
    db.add(evidence)
    db.commit()
    db.refresh(evidence)

    return {
        "evidence_id": evidence.evidence_id,
        "sanitized_filename": sanitized_filename,
        "file_path": file_path,
        "file_size_kb": evidence.file_size_kb,
        "exif_stripped": True,
        "metadata_summary": meta_summary,
        "message": "Shield Active: 100% of EXIF GPS coordinates, camera identifiers, and device metadata successfully purged."
    }

@router.get("/file/{filename}")
def get_sanitized_image(filename: str):
    file_path = settings.UPLOAD_FOLDER / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Evidence file not found")
    return FileResponse(path=str(file_path))
