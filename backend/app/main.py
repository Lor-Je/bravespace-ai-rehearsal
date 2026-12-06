from pathlib import Path
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from app.core.config import settings
from app.database.connection import engine, Base
from app.database.seed_data import seed_database, ensure_demo_students_seeded
from app.routers import auth, reports, cases, triage, restorative, compliance, admin, evidence

# Initialize DB tables and seed data
Base.metadata.create_all(bind=engine)

# Ensure schema migrations for existing SQLite databases
def run_schema_migrations():
    try:
        from sqlalchemy import text
        with engine.begin() as conn:
            try:
                conn.execute(text("ALTER TABLE ai_triage ADD COLUMN credibility_score INTEGER DEFAULT 85"))
            except Exception:
                pass
            try:
                conn.execute(text("ALTER TABLE ai_triage ADD COLUMN authenticity_assessment VARCHAR(100) DEFAULT 'High Reliability'"))
            except Exception:
                pass
            try:
                conn.execute(text("ALTER TABLE ai_triage ADD COLUMN image_authenticity VARCHAR(50) DEFAULT 'AUTHENTIC_CAPTURE'"))
            except Exception:
                pass
            try:
                conn.execute(text("ALTER TABLE ai_triage ADD COLUMN web_forensics_notes TEXT"))
            except Exception:
                pass
            try:
                conn.execute(text("ALTER TABLE users ADD COLUMN student_id_number VARCHAR(50)"))
            except Exception:
                pass
            try:
                conn.execute(text("ALTER TABLE users ADD COLUMN grade_section VARCHAR(120)"))
            except Exception:
                pass
            try:
                conn.execute(text("ALTER TABLE users ADD COLUMN campus_code VARCHAR(50)"))
            except Exception:
                pass
            try:
                conn.execute(text("ALTER TABLE users ADD COLUMN age INTEGER"))
            except Exception:
                pass
            try:
                conn.execute(text("ALTER TABLE users ADD COLUMN must_set_password BOOLEAN DEFAULT 0"))
            except Exception:
                pass
            try:
                conn.execute(text("ALTER TABLE incident_reports ADD COLUMN student_user_id INTEGER"))
            except Exception:
                pass
            try:
                # Retroactively auto-quarantine any existing low-credibility troll reports
                conn.execute(text("""
                    UPDATE cases 
                    SET case_status = 'QUARANTINED',
                        case_notes = COALESCE(case_notes, '') || ' [AI Auto-Quarantine: Low credibility score]'
                    WHERE case_id IN (
                        SELECT c.case_id 
                        FROM cases c 
                        JOIN incident_reports r ON c.report_id = r.report_id 
                        JOIN ai_triage t ON t.report_id = r.report_id 
                        WHERE t.credibility_score < 30 AND c.case_status IN ('ACTIVE', 'PENDING')
                    )
                """))
            except Exception:
                pass
            try:
                # Clean up any orphaned child records left behind by bulk deletes
                conn.execute(text("DELETE FROM ai_triage WHERE report_id NOT IN (SELECT report_id FROM incident_reports)"))
                conn.execute(text("DELETE FROM evidences WHERE report_id NOT IN (SELECT report_id FROM incident_reports)"))
                conn.execute(text("DELETE FROM case_messages WHERE report_id NOT IN (SELECT report_id FROM incident_reports)"))
                conn.execute(text("DELETE FROM cases WHERE report_id NOT IN (SELECT report_id FROM incident_reports)"))
                conn.execute(text("DELETE FROM mediation_sessions WHERE case_id NOT IN (SELECT case_id FROM cases)"))
                conn.execute(text("DELETE FROM behavioral_agreements WHERE case_id NOT IN (SELECT case_id FROM cases)"))
            except Exception:
                pass
    except Exception as mig_err:
        print(f"Schema migration notice: {mig_err}")

run_schema_migrations()
try:
    seed_database()
    ensure_demo_students_seeded()
except Exception as e:
    print(f"Database initialization notice: {e}")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="BraveSpace AI: An Anonymous Bullying Reporting and Restorative Justice Management System",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS configuration for local React Vite and external clients
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static file serving for sanitized evidence & compliance reports
app.mount("/uploads", StaticFiles(directory=str(settings.UPLOAD_FOLDER)), name="uploads")

# Include Modular Routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(reports.router, prefix=settings.API_V1_STR)
app.include_router(cases.router, prefix=settings.API_V1_STR)
app.include_router(triage.router, prefix=settings.API_V1_STR)
app.include_router(restorative.router, prefix=settings.API_V1_STR)
app.include_router(compliance.router, prefix=settings.API_V1_STR)
app.include_router(admin.router, prefix=settings.API_V1_STR)
app.include_router(evidence.router, prefix=settings.API_V1_STR)

@app.get("/health")
def health():
    return {"status": "healthy", "service": "BraveSpace AI Core"}

@app.get("/api/status")
def api_status():
    return {
        "system": "BraveSpace AI API",
        "version": settings.VERSION,
        "status": "Operational",
        "compliance": "DepEd RA 10627 & Data Privacy Act RA 10173 Aligned",
        "docs": "/docs"
    }

# Serve built React frontend (frontend/dist) in unified production hosting (Render / Docker / HF Spaces)
FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists() and (FRONTEND_DIST / "index.html").exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="frontend-assets")

    @app.get("/")
    def serve_frontend_root(request: Request):
        if "text/html" in request.headers.get("accept", ""):
            return FileResponse(str(FRONTEND_DIST / "index.html"))
        return api_status()

    @app.get("/{full_path:path}")
    def serve_frontend_spa(full_path: str):
        if full_path.startswith(("api/", "uploads/", "docs", "redoc", "openapi.json", "health")):
            raise HTTPException(status_code=404, detail="Not Found")
        candidate = (FRONTEND_DIST / full_path).resolve()
        try:
            candidate.relative_to(FRONTEND_DIST.resolve())
            if candidate.is_file():
                return FileResponse(str(candidate))
        except ValueError:
            pass
        return FileResponse(str(FRONTEND_DIST / "index.html"))
else:
    @app.get("/")
    def root():
        return api_status()
