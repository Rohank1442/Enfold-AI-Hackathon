"""Assemble the Stage 00 FastAPI app and serve the built React landing page."""

from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from app.config import load_settings

PROJECT_ROOT = Path(__file__).resolve().parent.parent
STATIC_DIR = PROJECT_ROOT / "app" / "static"


class HealthResponse(BaseModel):
    """Describe implemented capabilities without implying live assessment."""

    status: Literal["ok"] = "ok"
    assessment_configured: bool
    assessment_available: bool = False
    transcription_available: bool = False


def create_app() -> FastAPI:
    """Create routes and static assets for the minimal backend skeleton."""
    settings = load_settings()
    application = FastAPI(title="Scam Saathi", version="0.1.0")

    @application.get("/api/health", response_model=HealthResponse)
    def health() -> HealthResponse:
        """Report basic service readiness without returning secrets or paths."""
        return HealthResponse(
            assessment_configured=bool(settings.openai_api_key and settings.openai_model)
        )

    if STATIC_DIR.exists():
        assets_dir = STATIC_DIR / "assets"
        if assets_dir.exists():
            application.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @application.get("/")
    def landing_page() -> FileResponse:
        """Serve the built React landing page when the frontend is available."""
        page = STATIC_DIR / "index.html"
        if not page.is_file():
            raise HTTPException(status_code=503, detail="Frontend build unavailable.")
        return FileResponse(page)

    return application


app = create_app()
