"""Load and validate backend configuration without exposing secret values."""

from dataclasses import dataclass, field
import os
from pathlib import Path

from dotenv import load_dotenv


@dataclass(frozen=True)
class Settings:
    """Hold validated settings used by the backend."""

    openai_api_key: str = field(repr=False)
    openai_model: str
    stt_provider: str
    vosk_hi_model_path: str
    vosk_en_model_path: str
    whisper_model: str
    max_audio_seconds: int
    max_upload_bytes: int
    session_ttl_seconds: int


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
    """Load local .env values and validate Stage 00 configuration."""
    load_dotenv(Path(__file__).resolve().parent.parent / ".env")
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    model = os.getenv("OPENAI_MODEL", "").strip()
    if bool(api_key) != bool(model):
        raise ValueError("Set both OPENAI_API_KEY and OPENAI_MODEL, or leave both empty until Stage 03.")
    provider = os.getenv("STT_PROVIDER", "vosk").strip().lower()
    if provider not in {"vosk", "whisper"}:
        raise ValueError("STT_PROVIDER must be either 'vosk' or 'whisper'.")
    return Settings(
        openai_api_key=api_key,
        openai_model=model,
        stt_provider=provider,
        vosk_hi_model_path=os.getenv("VOSK_HI_MODEL_PATH", "").strip(),
        vosk_en_model_path=os.getenv("VOSK_EN_MODEL_PATH", "").strip(),
        whisper_model=os.getenv("WHISPER_MODEL", "small").strip(),
        max_audio_seconds=_positive_int("MAX_AUDIO_SECONDS", 45),
        max_upload_bytes=_positive_int("MAX_UPLOAD_BYTES", 8 * 1024 * 1024),
        session_ttl_seconds=_positive_int("SESSION_TTL_SECONDS", 900),
    )
