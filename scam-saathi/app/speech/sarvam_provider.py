"""Own Sarvam Realtime authentication, PCM framing, and event translation."""

import asyncio
import base64
import json
import logging
import math
from urllib.parse import urlencode

from pydantic import BaseModel, Field, ValidationError
from websockets.asyncio.client import ClientConnection, connect
from websockets.exceptions import ConnectionClosed, InvalidStatus

from app.config import Settings
from app.speech.base import STTError, STTEvent

ENDPOINT = "wss://api.sarvam.ai/speech-to-text-realtime/ws"
PRIVATE_LOGGER = logging.getLogger("scam_saathi.private_upstream")
PRIVATE_LOGGER.disabled = True  # WebSocket debug logs can otherwise expose auth headers.


class Transcript(BaseModel):
    """Validate only the documented provider transcript fields we consume."""

    utterance_idx: int = Field(ge=0, le=127, strict=True)
    text: str = Field(max_length=4000, strict=True)
    language: str | None = Field(default=None, max_length=16, pattern=r"^[a-zA-Z-]+$")


class SarvamStreamingSTT:
    """Implement the sole current strategy using the Realtime, not legacy, socket."""

    def __init__(self, settings: Settings) -> None:
        """Keep credentials private and initialise an unopened connection."""
        self._settings = settings
        self._socket: ClientConnection | None = None

    async def open(self) -> None:
        """Retry a transient handshake once, before any audio is transmitted."""
        if not self._settings.sarvam_api_key:
            raise STTError("not_configured")
        query = urlencode({
            "model": self._settings.stt_model, "language_code": "auto",
            "encoding": "linear16", "sample_rate": 16000,
            "stream_type": "balanced", "mode": "transcribe", "endpointing": "vad",
        })
        for attempt in range(2):
            try:
                self._socket = await connect(
                    f"{ENDPOINT}?{query}",
                    additional_headers={"API-SUBSCRIPTION-KEY": self._settings.sarvam_api_key},
                    open_timeout=5, close_timeout=1, max_size=32768, max_queue=8,
                    compression=None, logger=PRIVATE_LOGGER,
                )
                # Wait for acceptance before the browser is allowed to send PCM.
                async with asyncio.timeout(5):
                    event = json.loads(await self._socket.recv())
                if event.get("event") == "error":
                    raise STTError(self._error_code(event))
                if event.get("event") != "session.begin":
                    raise STTError("provider_protocol")
                return
            except InvalidStatus as error:
                status = error.response.status_code
                code = "auth" if status in {401, 403} else "quota" if status in {402, 429} else "network"
            except STTError:
                await self.close()
                raise
            except (OSError, TimeoutError, ConnectionClosed):
                code = "network"
            except (ValueError, TypeError, AttributeError):
                await self.close()
                raise STTError("provider_protocol") from None
            except Exception:
                await self.close()
                raise STTError("network") from None
            await self.close()
            if code != "network" or attempt == 1:
                raise STTError(code) from None
            await asyncio.sleep(0.3)

    async def send_audio(self, pcm: bytes) -> None:
        """Encode validated PCM only at the Sarvam boundary."""
        await self._send({"event": "audio_input", "audio": base64.b64encode(pcm).decode("ascii")})

    async def finish(self) -> None:
        """Send the documented end control; receive final transcripts until session.end."""
        await self._send({"event": "end"})

    async def _send(self, payload: dict) -> None:
        """Bound writes and prevent raw provider exceptions escaping the adapter."""
        try:
            async with asyncio.timeout(3):
                await self._socket.send(json.dumps(payload))
        except (ConnectionClosed, OSError, TimeoutError, AttributeError):
            raise STTError("network") from None

    async def receive(self) -> STTEvent:
        """Translate documented utterance counters to normalised segment indices."""
        while True:
            try:
                data = json.loads(await self._socket.recv())
                event = data.get("event")
                if event in {"transcript.partial", "transcript.final"}:
                    transcript = Transcript.model_validate(data)
                    return STTEvent(
                        "partial" if event.endswith("partial") else "final",
                        transcript.utterance_idx, transcript.text, transcript.language,
                    )
                if event == "vad.speech_start":
                    segment = data["utterance_idx"]
                    if type(segment) is not int or not 0 <= segment < 128:
                        raise STTError("provider_protocol")
                    return STTEvent("start", segment)
                if event == "error":
                    # Even a rejected chunk leaves a transcript gap: stop and ask for retry.
                    raise STTError(self._error_code(data))
                if event == "session.end":
                    duration = data.get("audio_duration_s")
                    duration = float(duration) if duration is not None else None
                    if duration is not None and (not math.isfinite(duration) or duration < 0):
                        raise STTError("provider_protocol")
                    return STTEvent("end", audio_seconds=duration)
            except (ValueError, TypeError, KeyError, AttributeError, ValidationError):
                raise STTError("provider_protocol") from None
            except (ConnectionClosed, OSError):
                raise STTError("network") from None

    @staticmethod
    def _error_code(data: dict) -> str:
        """Map documented provider errors without exposing its message or close reason."""
        code, status = data.get("code"), data.get("status_code")
        if code == "invalid_subscription_key" or status in {401, 403}:
            return "auth"
        if status in {402, 429}:
            return "quota"
        if code in {"invalid_model", "invalid_request", "invalid_config", "chunk_too_large"}:
            return "provider_config"
        if code == "inactivity_timeout":
            return "timeout"
        return "network"

    async def close(self) -> None:
        """Close promptly without leaking provider diagnostics during cleanup."""
        socket, self._socket = self._socket, None
        if socket is not None:
            try:
                await socket.close()
            except Exception:
                pass
