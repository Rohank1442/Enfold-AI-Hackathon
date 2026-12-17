"""Assemble FastAPI's health, consent-bound STT stream, and React static build."""

from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, WebSocket
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from app.config import Settings, load_settings
from app.assessment import ResponsesReasoner
from app.conversation import Reasoner
from app.speech.sarvam_provider import SarvamStreamingSTT
from app.streaming import ProviderFactory, StreamGate, serve_stream

PROJECT_ROOT = Path(__file__).resolve().parent.parent
STATIC_DIR = PROJECT_ROOT / "app" / "static"


class HealthResponse(BaseModel):
    """Describe implemented capabilities without implying live assessment."""

    status: Literal["ok"] = "ok"
    assessment_configured: bool
    assessment_available: bool = False
    transcription_available: bool = False
    transcription_configured: bool


def create_app(settings: Settings | None = None, provider_factory: ProviderFactory = SarvamStreamingSTT, reasoner: Reasoner | None = None) -> FastAPI:
    """Create routes and static assets for the minimal backend skeleton."""
    settings = settings or load_settings()
    application = FastAPI(title="Scam Saathi", version="0.1.0")
    gate = StreamGate(settings.max_streams)

    @application.get("/api/health", response_model=HealthResponse)
    def health() -> HealthResponse:
        """Report basic service readiness without returning secrets or paths."""
        assessment_ready = (
            bool(settings.gemini_api_key and settings.gemini_model)
            if settings.reasoning_provider == "gemini"
            else bool(settings.openai_api_key and settings.openai_model)
        )
        return HealthResponse(
            assessment_configured=assessment_ready,
            transcription_configured=bool(settings.sarvam_api_key),
        )

    @application.websocket("/api/stream")
    async def stream(socket: WebSocket) -> None:
        """Delegate one consent-checked stream to the STT application service."""
        await serve_stream(socket, settings, provider_factory, gate, reasoner or ResponsesReasoner(settings))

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
