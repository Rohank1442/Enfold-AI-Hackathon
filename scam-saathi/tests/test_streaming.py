"""Verify the real ASGI WebSocket flow with an injected deterministic STT strategy."""

import asyncio
from dataclasses import replace
import os
import struct
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from app.config import load_settings
with patch.dict(os.environ, {}, clear=True), patch("app.config.load_dotenv"):
    from app.main import create_app
from app.privacy import mask_transcript
from app.speech.base import STTError, STTEvent
from app.streaming import AudioBudget, TranscriptTracker

ORIGIN = "http://127.0.0.1:8000"
START = {"type": "start", "consent": True, "language": "hi-IN", "generation": "test-flow", "sample_rate": 16000, "encoding": "pcm_s16le"}


class FakeSTT:
    """Supply evolving hypotheses without any network call or production fixture path."""

    def __init__(self) -> None:
        """Keep test-only transient events and resource counters."""
        self.events = asyncio.Queue()
        self.frames = []
        self.closed = False
        self.finish_called = False

    async def open(self) -> None:
        """Complete the test handshake without using credentials."""

    async def send_audio(self, pcm: bytes) -> None:
        """Emit a partial on each accepted frame to test revision replacement."""
        self.frames.append(pcm)
        await self.events.put(STTEvent("partial", 0, "Never share OTP 123456", "en-IN"))

    async def receive(self) -> STTEvent:
        """Wait like a real provider until a transcript/control event arrives."""
        return await self.events.get()

    async def finish(self) -> None:
        """Emit a duplicated final followed by the provider usage summary."""
        self.finish_called = True
        await self.events.put(STTEvent("final", 0, "Never share OTP 123456", "en-IN"))
        await self.events.put(STTEvent("final", 0, "Never share OTP 123456", "en-IN"))
        await self.events.put(STTEvent("end", audio_seconds=0.1))

    async def close(self) -> None:
        """Expose cleanup for assertions after browser/server cancellation."""
        self.closed = True


class StreamingTests(unittest.TestCase):
    """Exercise consent, audio admission, redacted events, and safe failure paths."""

    def setUp(self) -> None:
        """Build an isolated app with a fake provider supplied only by test injection."""
        with patch.dict(os.environ, {}, clear=True), patch("app.config.load_dotenv"):
            self.settings = replace(load_settings(), max_streams=1)
        self.providers = []

        def factory(settings):
            """Record provider construction so pre-consent I/O is testable."""
            provider = FakeSTT()
            self.providers.append(provider)
            return provider

        self.client = TestClient(create_app(self.settings, factory))

    def test_origin_and_consent_precede_provider_construction(self) -> None:
        """Reject unknown origins, missing consent, and incompatible formats before STT."""
        with self.assertRaises(WebSocketDisconnect):
            with self.client.websocket_connect("/api/stream", headers={"origin": "https://untrusted.invalid"}):
                pass
        for overrides in ({"consent": False}, {"consent": "true"}, {"consent": 1}, {"sample_rate": 48000}, {"language": "unknown"}):
            with self.subTest(overrides=overrides), self.client.websocket_connect("/api/stream", headers={"origin": ORIGIN}) as socket:
                socket.send_json({**START, **overrides})
                self.assertEqual(socket.receive_json()["code"], "consent")
        self.assertEqual(self.providers, [])

    def test_partial_final_usage_and_no_duplicate_final(self) -> None:
        """Run the full browser protocol and retain negation while masking a secret."""
        with self.client.websocket_connect("/api/stream", headers={"origin": ORIGIN}) as socket:
            socket.send_json(START)
            ready = socket.receive_json()
            self.assertEqual(ready["type"], "ready")
            socket.send_bytes(struct.pack(">I", 0) + bytes(3200))
            partial = socket.receive_json()
            self.assertEqual(partial["type"], "transcript.partial")
            self.assertNotIn("123456", partial["text"])
            self.assertIn("Never", partial["text"])
            self.assertEqual(partial["language"], "en-IN")
            socket.send_json({"type": "stop"})
            final = socket.receive_json()
            complete = socket.receive_json()
            self.assertEqual(final["type"], "transcript.final")
            self.assertEqual(final["segment_id"], partial["segment_id"])
            self.assertGreater(final["revision"], partial["revision"])
            self.assertEqual(complete["type"], "complete")
            self.assertEqual(complete["billed_audio_seconds"], 0.1)
            self.assertEqual(complete["sent_audio_seconds"], 0.1)
        self.assertTrue(self.providers[0].closed)
        self.assertTrue(self.providers[0].finish_called)

    def test_invalid_frames_are_never_forwarded(self) -> None:
        """Reject a wrong sequence, odd sample, or oversized frame at the boundary."""
        for frame in (struct.pack(">I", 1) + b"\0\0", struct.pack(">I", 0) + b"\0", bytes(3206)):
            with self.subTest(length=len(frame)), self.client.websocket_connect("/api/stream", headers={"origin": ORIGIN}) as socket:
                socket.send_json(START)
                socket.receive_json()
                socket.send_bytes(frame)
                self.assertEqual(socket.receive_json()["type"], "error")
            self.assertEqual(self.providers[-1].frames, [])
            self.assertTrue(self.providers[-1].closed)

    def test_cancel_cleans_up_and_returns_connection_slot(self) -> None:
        """Discard the stream on cancellation without finalizing/replaying audio."""
        for _ in range(2):
            with self.client.websocket_connect("/api/stream", headers={"origin": ORIGIN}) as socket:
                socket.send_json(START)
                self.assertEqual(socket.receive_json()["type"], "ready")
                socket.send_json({"type": "cancel"})
                with self.assertRaises(WebSocketDisconnect):
                    socket.receive_json()
            self.assertTrue(self.providers[-1].closed)
            self.assertFalse(self.providers[-1].finish_called)

    def test_drain_timeout_releases_resources(self) -> None:
        """A provider that never emits its final must produce an error, not completion."""
        with patch("app.streaming.DRAIN_TIMEOUT", 0.02), self.client.websocket_connect("/api/stream", headers={"origin": ORIGIN}) as socket:
            socket.send_json(START)
            socket.receive_json()
            self.providers[-1].finish = self.providers[-1].open
            socket.send_json({"type": "stop"})
            self.assertEqual(socket.receive_json()["code"], "final_timeout")
        self.assertTrue(self.providers[-1].closed)

    def test_admission_bounds_concurrent_streams(self) -> None:
        """A second live stream is rejected before another provider is created."""
        with self.client.websocket_connect("/api/stream", headers={"origin": ORIGIN}) as first:
            first.send_json(START)
            first.receive_json()
            with self.client.websocket_connect("/api/stream", headers={"origin": ORIGIN}) as second:
                self.assertEqual(second.receive_json()["code"], "busy")
            self.assertEqual(len(self.providers), 1)
            first.send_json({"type": "cancel"})

    def test_missing_key_is_a_recoverable_error(self) -> None:
        """The real adapter with no key fails safely without an external request."""
        with TestClient(create_app(self.settings)).websocket_connect("/api/stream", headers={"origin": ORIGIN}) as socket:
            socket.send_json(START)
            self.assertEqual(socket.receive_json()["code"], "not_configured")

    def test_audio_duration_is_enforced(self) -> None:
        """Reject data beyond the configured audio budget, independent of compressed size."""
        budget = AudioBudget(replace(self.settings, max_audio_seconds=1))
        for sequence in range(10):
            budget.accept(struct.pack(">I", sequence) + bytes(3200))
        with self.assertRaisesRegex(STTError, "audio_limit"):
            budget.accept(struct.pack(">I", 10) + b"\0\0")

    def test_partial_revisions_and_finalization_are_idempotent(self) -> None:
        """Handle late negation and reordered events without raw history or duplicate finals."""
        tracker = TranscriptTracker("session", "generation")
        first = tracker.apply(STTEvent("partial", 0, "share OTP"))
        self.assertIsNone(tracker.apply(STTEvent("partial", 0, "share OTP")))
        revised = tracker.apply(STTEvent("partial", 0, "never share OTP"))
        self.assertGreater(revised["revision"], first["revision"])
        with self.assertRaisesRegex(STTError, "final_timeout"):
            tracker.check_complete()
        tracker.apply(STTEvent("final", 0, "never share OTP"))
        self.assertIsNone(tracker.apply(STTEvent("partial", 0, "stale")))
        self.assertIsNone(tracker.apply(STTEvent("final", 0, "never share OTP")))
        tracker.check_complete()
        with self.assertRaisesRegex(STTError, "empty"):
            TranscriptTracker("s", "g").check_complete()

    def test_caption_masking_preserves_negation_and_indicator_words(self) -> None:
        """Conceal common digits/identifiers and spoken numbers across cumulative revisions."""
        for text in ("Never share OTP १२३४५६", "OTP one two three four five six मत बताना", "email fictional@example.invalid link https://example.invalid/private"):
            masked = mask_transcript(text)
            self.assertNotRegex(masked, r"\d|example\.invalid|\bone\b")
            self.assertIn("•••", masked)
        self.assertIn("मत", mask_transcript("OTP १२३ किसी को मत बताना"))
        self.assertIn("not", mask_transcript("password is not sunflower"))
        self.assertNotIn("sunflower", mask_transcript("password is not sunflower"))
