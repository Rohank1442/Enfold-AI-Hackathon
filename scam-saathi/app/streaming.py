"""Own consent-bound browser streams, audio limits, transcript revisions, and cleanup."""

import asyncio
from collections import deque
from collections.abc import Callable
from hashlib import sha256
import json
import struct
import time
from typing import Literal
from uuid import uuid4

from fastapi import WebSocket, WebSocketDisconnect
from pydantic import BaseModel, ConfigDict, Field, ValidationError, field_validator

from app.config import Settings
from app.privacy import mask_transcript
from app.conversation import Conversation, Reasoner
from app.assessment import AssessmentError
from app.speech.base import STTError, STTEvent, StreamingSTT

ProviderFactory = Callable[[Settings], StreamingSTT]
FRAME_BYTES = 3200
SAMPLE_BYTES_PER_SECOND = 32000
DRAIN_TIMEOUT = 8


class StartMessage(BaseModel):
    """Validate the complete application consent/format handshake before upstream I/O."""

    model_config = ConfigDict(extra="forbid", strict=True)
    type: Literal["start"]
    consent: Literal[True]
    reasoning_consent: bool = False
    language: Literal["hi-IN", "en-IN"]
    generation: str = Field(pattern=r"^[A-Za-z0-9_-]{1,64}$")
    sample_rate: Literal[16000]
    encoding: Literal["pcm_s16le"]

    @field_validator("consent", mode="before")
    @classmethod
    def explicit_consent(cls, value: object) -> bool:
        """Reject numeric/string truthiness; only a literal true represents consent."""
        if value is not True:
            raise ValueError("Explicit consent is required.")
        return True


class StreamGate:
    """Bound concurrent and per-minute connection attempts without user identifiers."""

    def __init__(self, maximum: int) -> None:
        """Maintain a small global budget for the initial single-process deployment."""
        self.maximum = maximum
        self.active = 0
        self.attempts: deque[float] = deque()

    def acquire(self) -> bool:
        """Admit atomically on the event loop, before any await or provider connection."""
        now = time.monotonic()
        while self.attempts and self.attempts[0] < now - 60:
            self.attempts.popleft()
        if self.active >= self.maximum or len(self.attempts) >= 12:
            return False
        self.active += 1
        self.attempts.append(now)
        return True

    def release(self) -> None:
        """Return a slot even after malformed requests or cancellation."""
        self.active -= 1


class AudioBudget:
    """Validate binary sequence headers and PCM size/duration before forwarding."""

    def __init__(self, settings: Settings) -> None:
        """Keep only byte counters, never an audio backlog."""
        self.limit = min(settings.max_upload_bytes, settings.max_audio_seconds * SAMPLE_BYTES_PER_SECOND)
        self.sequence = 0
        self.bytes = 0
        self.started: float | None = None

    def accept(self, frame: bytes) -> bytes:
        """Return a valid PCM payload or reject the stream before upstream send."""
        if not 6 <= len(frame) <= FRAME_BYTES + 4 or (len(frame) - 4) % 2:
            raise STTError("audio_format")
        sequence = struct.unpack(">I", frame[:4])[0]
        if sequence != self.sequence:
            raise STTError("audio_sequence")
        if self.bytes + len(frame) - 4 > self.limit:
            raise STTError("audio_limit")
        self.started = self.started if self.started is not None else time.monotonic()
        self.sequence += 1
        self.bytes += len(frame) - 4
        return frame[4:]


class TranscriptTracker:
    """Deduplicate bounded segments using hashes and final flags rather than raw history."""

    def __init__(self, session_id: str, generation: str) -> None:
        """Create a per-connection namespace that cannot collide after a reconnect."""
        self.session_id = session_id
        self.generation = generation
        self.segments: dict[int, tuple[bytes, int, bool]] = {}
        self.final_characters = 0
        self.nonempty_finals = 0

    def apply(self, event: STTEvent) -> dict | None:
        """Replace partials, commit finals once, and mask text before it leaves the backend."""
        if event.kind not in {"start", "partial", "final"}:
            return None
        if not 0 <= event.segment < 128 or len(event.text) > 4000:
            raise STTError("provider_protocol")
        previous, revision, final = self.segments.get(event.segment, (b"", 0, False))
        if final:
            return None
        if event.kind == "start":
            self.segments.setdefault(event.segment, (b"", 0, False))
            return None
        fingerprint = sha256(event.text.encode("utf-8")).digest()
        is_final = event.kind == "final"
        if fingerprint == previous and not is_final:
            return None
        masked = mask_transcript(event.text)
        if is_final:
            self.final_characters += len(masked)
            if self.final_characters > 12000:
                raise STTError("audio_limit")
            self.nonempty_finals += bool(event.text.strip())
        self.segments[event.segment] = (fingerprint, revision + 1, is_final)
        return {
            "type": f"transcript.{event.kind}", "session_id": self.session_id,
            "generation": self.generation, "segment_id": f"{self.session_id}:{event.segment}",
            "order": event.segment, "revision": revision + 1, "text": masked,
            "language": event.language,
        }

    def check_complete(self) -> None:
        """Never present a partial-only, missing-final, or silent stream as completed speech."""
        if any(not item[2] for item in self.segments.values()):
            raise STTError("final_timeout")
        if not self.nonempty_finals:
            raise STTError("empty")


async def send_event(socket: WebSocket, data: dict) -> None:
    """Bound outgoing writes so a slow client cannot grow a transcript queue."""
    try:
        async with asyncio.timeout(2):
            await socket.send_json(data)
    except TimeoutError:
        raise STTError("backpressure") from None


async def report_error(socket: WebSocket, code: str) -> None:
    """Attempt safe error delivery even when a disconnected client cannot receive it."""
    try:
        await send_event(socket, {"type": "error", "code": code})
    except (RuntimeError, WebSocketDisconnect, STTError, OSError):
        pass


async def relay_stream(socket: WebSocket, provider: StreamingSTT, start: StartMessage, settings: Settings, conversation: Conversation | None = None, reasoner: Reasoner | None = None) -> None:
    """Run audio sending, transcript receiving, and final-drain supervision together."""
    budget = AudioBudget(settings)
    tracker = TranscriptTracker(str(uuid4()), start.generation)
    stopped = asyncio.Event()
    transcribed = asyncio.Event()
    stopped_at: float | None = None
    first_partial: float | None = None

    async def receive_audio() -> None:
        """Process browser controls concurrently so cancellation works during finalization."""
        nonlocal stopped_at
        while True:
            message = await socket.receive()
            if message["type"] == "websocket.disconnect":
                raise WebSocketDisconnect()
            frame = message.get("bytes")
            if frame is not None:
                if stopped.is_set():
                    raise STTError("protocol")
                await provider.send_audio(budget.accept(frame))
                continue
            raw = message.get("text", "")
            if len(raw) > 128:
                raise STTError("protocol")
            try:
                control = json.loads(raw)
            except ValueError:
                raise STTError("protocol") from None
            if control == {"type": "cancel"}:
                raise STTError("cancelled")
            if control != {"type": "stop"} or stopped.is_set():
                raise STTError("protocol")
            stopped_at = time.monotonic()
            stopped.set()
            await provider.finish()

    async def receive_transcripts() -> None:
        """Publish only normalised, redacted events and numeric completion metrics."""
        nonlocal first_partial
        while True:
            event = await provider.receive()
            if event.kind == "end":
                if not stopped.is_set():
                    raise STTError("network")
                tracker.check_complete()
                transcribed.set()
                if conversation is not None:
                    await send_event(socket, {"type": "assessing", "generation": start.generation})
                    try:
                        async with asyncio.timeout(15):
                            decision = await conversation.assess_turn(reasoner)
                    except AssessmentError as error:
                        raise STTError(f"reasoning_{error}") from None
                    if decision is None:
                        raise STTError("reasoning_invalid_response")
                    await send_event(socket, {"type": "assessment", "generation": start.generation, **decision})
                    return
                await send_event(socket, {
                    "type": "complete", "generation": start.generation,
                    "sent_audio_seconds": round(budget.bytes / SAMPLE_BYTES_PER_SECOND, 3),
                    "billed_audio_seconds": event.audio_seconds,
                    "first_partial_ms": first_partial,
                    "finalization_ms": round((time.monotonic() - stopped_at) * 1000),
                })
                return
            outgoing = tracker.apply(event)
            if outgoing:
                if conversation is not None:
                    conversation.update(outgoing["segment_id"], outgoing["revision"], outgoing["text"], event.kind == "final")
                if event.kind == "partial" and first_partial is None and budget.started is not None and event.text.strip():
                    first_partial = round((time.monotonic() - budget.started) * 1000)
                await send_event(socket, outgoing)

    async def drain_deadline() -> None:
        """Time out the receiver even if no further provider events arrive after Done."""
        await stopped.wait()
        try:
            async with asyncio.timeout(DRAIN_TIMEOUT):
                await transcribed.wait()
        except TimeoutError:
            raise STTError("final_timeout") from None
        await asyncio.Future()  # Reasoning has its own deadline; keep cancellation supervision alive.

    await send_event(socket, {"type": "ready", "generation": start.generation, "session_id": tracker.session_id, "max_audio_seconds": settings.max_audio_seconds})
    tasks = [asyncio.create_task(job()) for job in (receive_audio, receive_transcripts, drain_deadline)]
    try:
        async with asyncio.timeout(settings.max_audio_seconds + 40):
            done, _ = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
            # Inspect all completed tasks; a simultaneous disconnect must not look successful.
            for task in done:
                task.result()
    finally:
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)


async def serve_stream(socket: WebSocket, settings: Settings, factory: ProviderFactory, gate: StreamGate, reasoner: Reasoner | None = None) -> None:
    """Enforce Origin, admission, explicit consent, and cleanup around one STT stream."""
    if socket.headers.get("origin") not in settings.app_origins:
        await socket.close(code=1008)
        return
    await socket.accept()
    admitted = gate.acquire()
    provider: StreamingSTT | None = None
    conversation: Conversation | None = None
    try:
        if not admitted:
            raise STTError("busy")
        for turn in range(3):
            async with asyncio.timeout(5 if turn == 0 else min(120, settings.session_ttl_seconds)):
                message = await socket.receive()
            raw = message.get("text", "")
            if message["type"] == "websocket.disconnect":
                return
            if not raw or len(raw) > 2048:
                raise STTError("consent")
            try:
                start = StartMessage.model_validate_json(raw)
            except (ValidationError, ValueError):
                raise STTError("consent") from None
            if turn == 0 and start.reasoning_consent:
                if reasoner is None:
                    raise STTError("reasoning_not_configured")
                conversation = Conversation(start.language, True, settings.session_ttl_seconds)
            if conversation is not None and (not start.reasoning_consent or start.language != conversation.language):
                raise STTError("consent")
            provider = factory(settings)
            await provider.open()
            await relay_stream(socket, provider, start, settings, conversation, reasoner)
            await provider.close()
            provider = None
            if conversation is None or conversation.completed:
                break
    except STTError as error:
        if error.code != "cancelled":
            await report_error(socket, error.code)
    except TimeoutError:
        await report_error(socket, "timeout")
    except (WebSocketDisconnect, OSError):
        pass
    except Exception:
        # Do not forward exception text: provider diagnostics may contain private data.
        await report_error(socket, "network")
    finally:
        if conversation is not None:
            conversation.close()
        if provider is not None:
            try:
                await provider.close()
            except Exception:
                pass  # A cleanup failure must not leak credentials or retain an admission slot.
        if admitted:
            gate.release()
        try:
            await socket.close()
        except (RuntimeError, WebSocketDisconnect, OSError):
            pass
