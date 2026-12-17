"""Verify consent, multi-turn reasoning, quota errors, and cancellation over application sockets."""

import asyncio
import os
import struct
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from tests.test_streaming import FakeSTT, START, ORIGIN, create_app
from tests.test_conversation import FakeReasoner
from app.config import load_settings
from app.assessment import AssessmentError


class ReasoningStreamTests(unittest.TestCase):
    """Use injected providers so no automated test consumes API credit."""

    def setUp(self):
        """Isolate account secrets and all provider traffic."""
        with patch.dict(os.environ, {}, clear=True), patch("app.config.load_dotenv"):
            self.settings = load_settings()

    def turn(self, socket, reasoning=True):
        """Send one short finalised audio turn and return the post-transcript event."""
        socket.send_json({**START, "reasoning_consent": reasoning})
        self.assertEqual(socket.receive_json()["type"], "ready")
        socket.send_bytes(struct.pack(">I", 0) + bytes(3200))
        self.assertEqual(socket.receive_json()["type"], "transcript.partial")
        socket.send_json({"type": "stop"})
        self.assertEqual(socket.receive_json()["type"], "transcript.final")
        return socket.receive_json()

    def test_consent_prevents_reasoning(self):
        """Legacy transcription consent alone must never invoke OpenAI."""
        model = FakeReasoner()
        with TestClient(create_app(self.settings, lambda _: FakeSTT(), model)) as client:
            with client.websocket_connect("/api/stream", headers={"origin": ORIGIN}) as socket:
                self.assertEqual(self.turn(socket, False)["type"], "complete")
        self.assertFalse(model.calls)

    def test_followups_share_context_and_cap(self):
        """Keep final segments across three turns while allowing only two questions."""
        model = FakeReasoner("follow_up")
        with TestClient(create_app(self.settings, lambda _: FakeSTT(), model)) as client:
            with client.websocket_connect("/api/stream", headers={"origin": ORIGIN}) as socket:
                for index in range(3):
                    self.assertEqual(self.turn(socket)["type"], "assessing")
                    event = socket.receive_json()
                    self.assertEqual(event["kind"], "follow_up" if index < 2 else "result")
                    self.assertIn("action_text", event)
        self.assertEqual([item[2] for item in model.calls], [0, 1, 2])
        self.assertNotIn("123456", str(model.calls))

    def test_quota_is_not_a_verdict(self):
        """Report reviewed failure codes without generating a safe result."""
        class Failed:
            """Simulate exhausted account credit."""
            async def assess(self, *args):
                """Fail without a model decision."""
                raise AssessmentError("quota")
        with TestClient(create_app(self.settings, lambda _: FakeSTT(), Failed())) as client:
            with client.websocket_connect("/api/stream", headers={"origin": ORIGIN}) as socket:
                self.assertEqual(self.turn(socket)["type"], "assessing")
                self.assertEqual(socket.receive_json(), {"type": "error", "code": "reasoning_quota"})

    def test_cancel_interrupts_reasoning(self):
        """Cancel a pending async request and allow its cleanup to run."""
        class Pending:
            """Expose cancellation without keeping request text."""
            cancelled = False
            async def assess(self, *args):
                """Wait until browser cancellation tears down the task."""
                try:
                    await asyncio.Future()
                finally:
                    self.cancelled = True
        model = Pending()
        with TestClient(create_app(self.settings, lambda _: FakeSTT(), model)) as client:
            with client.websocket_connect("/api/stream", headers={"origin": ORIGIN}) as socket:
                self.assertEqual(self.turn(socket)["type"], "assessing")
                socket.send_json({"type": "cancel"})
                socket.receive()
        self.assertTrue(model.cancelled)
