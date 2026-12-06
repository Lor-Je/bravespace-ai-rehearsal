from typing import Optional
from sqlalchemy.orm import Session
from app.database.models import AuditLog

def log_audit_event(
    db: Session,
    action: str,
    module: str,
    user_id: Optional[int] = None,
    user_email: Optional[str] = None,
    ip_address: str = "127.0.0.1",
    details: Optional[str] = None
) -> AuditLog:
    """
    Creates an immutable audit log entry for compliance tracking.
    """
    log_entry = AuditLog(
        user_id=user_id,
        user_email=user_email or ("Anonymous" if not user_id else "Staff"),
        action=action,
        module=module,
        ip_address=ip_address,
        details=details
    )
    db.add(log_entry)
    db.commit()
    db.refresh(log_entry)
    return log_entry
