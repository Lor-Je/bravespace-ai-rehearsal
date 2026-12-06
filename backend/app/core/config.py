import os
from pathlib import Path
from pydantic import BaseModel
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent

# Automatically load .env if present in backend or root
load_dotenv(BASE_DIR / ".env")
load_dotenv(BASE_DIR.parent / ".env")

UPLOADS_DIR = BASE_DIR / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)

class Settings(BaseModel):
    PROJECT_NAME: str = "BraveSpace AI"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Gemini Multimodal AI
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-flash-lite-latest")
    
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "bravespace-super-secret-jwt-key-2026-deped-rj-secure-token")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # Database (Defaults to SQLite for local zero-config; supports PostgreSQL/MySQL via DATABASE_URL)
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        f"sqlite:///{BASE_DIR}/bravespace.db"
    ).replace("postgres://", "postgresql://", 1)
    
    # File Storage
    UPLOAD_FOLDER: Path = UPLOADS_DIR
    MAX_FILE_SIZE_MB: int = 15

settings = Settings()
