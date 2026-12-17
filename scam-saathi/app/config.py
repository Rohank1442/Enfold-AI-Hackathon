"""Load and validate backend configuration without exposing secret values."""

from dataclasses import dataclass, field
import os
from pathlib import Path
from urllib.parse import urlsplit

from dotenv import load_dotenv

DEFAULT_STT_MODEL = "saaras:v4"
DEFAULT_OPENAI_MODEL = "gpt-6.1-terra"
DEFAULT_GEMINI_MODEL = "gemini-3-flash-preview"
REASONING_PROVIDERS = {"openai", "gemini"}


@dataclass(frozen=True)
class Settings:
    """Hold validated settings used by the backend."""

    sarvam_api_key: str = field(repr=False)
    openai_api_key: str = field(repr=False)
    openai_model: str
    stt_provider: str
    stt_model: str
    max_audio_seconds: int
    max_upload_bytes: int
    session_ttl_seconds: int
    app_origins: tuple[str, ...]
    max_streams: int
    reasoning_provider: str = "openai"
    gemini_api_key: str = field(default="", repr=False)
    gemini_model: str = DEFAULT_GEMINI_MODEL


def _positive_int(name: str, default: int) -> int:
    """Read a positive integer environment value with a useful error."""
    raw_value = os.getenv(name, str(default))
    try:
        value = int(raw_value)
    except ValueError as error:
        raise ValueError(f"{name} must be a whole number.") from error
    if value <= 0:
        raise ValueError(f"{name} must be greater than zero.")
    return value


def load_settings() -> Settings:
    """Load backend settings while allowing keyless setup before integration."""
    load_dotenv(Path(__file__).resolve().parent.parent / ".env")
    provider = os.getenv("STT_PROVIDER", "sarvam").strip().lower()
    if provider != "sarvam":
        raise ValueError("STT_PROVIDER must be 'sarvam'; local providers are not implemented.")
    stt_model = os.getenv("STT_MODEL", "").strip() or DEFAULT_STT_MODEL
    if stt_model != DEFAULT_STT_MODEL:
        raise ValueError("STT_MODEL must be 'saaras:v4' for the selected Realtime STT integration.")
    origins = tuple(value.strip().rstrip("/") for value in os.getenv(
        "APP_ORIGINS", "http://127.0.0.1:8000,http://localhost:8000,http://127.0.0.1:5173,http://localhost:5173"
    ).split(","))
    for origin in origins:
        parsed = urlsplit(origin)
        if parsed.scheme not in {"http", "https"} or not parsed.netloc or parsed.path or parsed.query or parsed.fragment or parsed.username:
            raise ValueError("APP_ORIGINS must contain HTTP(S) origins without credentials, paths, or wildcards.")
        if "*" in origin:
            raise ValueError("APP_ORIGINS must not contain wildcards.")
    max_streams = _positive_int("MAX_STREAMS", 2)
    if max_streams > 8:
        raise ValueError("MAX_STREAMS must not exceed eight for this single-process build.")
    reasoning_provider = os.getenv("REASONING_PROVIDER", "").strip().lower() or "openai"
    if reasoning_provider not in REASONING_PROVIDERS:
        raise ValueError("REASONING_PROVIDER must be 'openai' or 'gemini'.")
    return Settings(
        sarvam_api_key=os.getenv("SARVAM_API_KEY", "").strip(),
        openai_api_key=os.getenv("OPENAI_API_KEY", "").strip(),
        openai_model=os.getenv("OPENAI_MODEL", "").strip() or DEFAULT_OPENAI_MODEL,
        stt_provider=provider,
        stt_model=stt_model,
        max_audio_seconds=_positive_int("MAX_AUDIO_SECONDS", 45),
        max_upload_bytes=_positive_int("MAX_UPLOAD_BYTES", 8 * 1024 * 1024),
        session_ttl_seconds=_positive_int("SESSION_TTL_SECONDS", 900),
        app_origins=origins,
        max_streams=max_streams,
        reasoning_provider=reasoning_provider,
        gemini_api_key=os.getenv("GEMINI_API_KEY", "").strip(),
        gemini_model=os.getenv("GEMINI_MODEL", "").strip() or DEFAULT_GEMINI_MODEL,
    )
