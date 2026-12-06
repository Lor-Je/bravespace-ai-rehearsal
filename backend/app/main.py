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

# Ensure schema migrations for existing SQLite or PostgreSQL databases
def run_schema_migrations():
    try:
        from sqlalchemy import inspect as sa_inspect, text
        inspector = sa_inspect(engine)
        table_names = set(inspector.get_table_names())
        column_migrations = {
            "ai_triage": [
                ("credibility_score", "INTEGER DEFAULT 85"),
                ("authenticity_assessment", "VARCHAR(100) DEFAULT 'High Reliability'"),
                ("image_authenticity", "VARCHAR(50) DEFAULT 'AUTHENTIC_CAPTURE'"),
                ("web_forensics_notes", "TEXT"),
            ],
            "users": [
                ("student_id_number", "VARCHAR(50)"),
                ("grade_section", "VARCHAR(120)"),
                ("campus_code", "VARCHAR(50)"),
                ("age", "INTEGER"),
                ("must_set_password", "BOOLEAN DEFAULT FALSE"),
            ],
            "incident_reports": [
                ("student_user_id", "INTEGER"),
            ],
        }
        for table, cols in column_migrations.items():
            if table not in table_names:
                continue
            existing_cols = {c["name"] for c in inspector.get_columns(table)}
            for col_name, col_type in cols:
                if col_name not in existing_cols:
                    try:
                        with engine.begin() as conn:
                            conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {col_name} {col_type}"))
                    except Exception:
                        pass

        try:
            with engine.begin() as conn:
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
            with engine.begin() as conn:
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
