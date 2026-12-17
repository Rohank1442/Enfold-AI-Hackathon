"""Verify Sarvam's documented wire contract without transmitting audio or credentials."""

import base64
from dataclasses import replace
import json
import os
import unittest
from unittest.mock import AsyncMock, patch
from urllib.parse import parse_qs, urlsplit

from app.config import load_settings
from app.speech.base import STTError
from app.speech.sarvam_provider import SarvamStreamingSTT


class SarvamProviderTests(unittest.IsolatedAsyncioTestCase):
    """Keep provider-specific protocol tests behind the strategy boundary."""

    def setUp(self) -> None:
        """Use only synthetic credentials and a mocked upstream transport."""
        with patch.dict(os.environ, {}, clear=True), patch("app.config.load_dotenv"):
            self.settings = replace(load_settings(), sarvam_api_key="synthetic-provider-key")
        self.socket = AsyncMock()
        self.socket.recv.return_value = json.dumps({"event": "session.begin", "request_id": "synthetic-id"})
        self.connection = patch("app.speech.sarvam_provider.connect", new_callable=AsyncMock)
        self.connect = self.connection.start()
        self.connect.return_value = self.socket
        self.addCleanup(self.connection.stop)
        self.provider = SarvamStreamingSTT(self.settings)

    async def test_realtime_endpoint_header_and_pcm_contract(self) -> None:
        """Use v4/auto/PCM and keep authentication solely in backend request headers."""
        await self.provider.open()
        call = self.connect.call_args
        url = urlsplit(call.args[0])
        self.assertEqual(url.path, "/speech-to-text-realtime/ws")
        query = parse_qs(url.query)
        self.assertEqual(query["model"], ["saaras:v4"])
        self.assertEqual(query["language_code"], ["auto"])
        self.assertEqual(query["sample_rate"], ["16000"])
        self.assertEqual(query["endpointing"], ["vad"])
        self.assertEqual(query["stream_type"], ["balanced"])
        self.assertNotIn(self.settings.sarvam_api_key, call.args[0])
        self.assertEqual(call.kwargs["additional_headers"]["API-SUBSCRIPTION-KEY"], "synthetic-provider-key")
        await self.provider.send_audio(b"\x01\x02")
        wire = json.loads(self.socket.send.call_args.args[0])
        self.assertEqual(wire["event"], "audio_input")
        self.assertEqual(base64.b64decode(wire["audio"]), b"\x01\x02")
        await self.provider.finish()
        self.assertEqual(json.loads(self.socket.send.call_args.args[0]), {"event": "end"})
        await self.provider.close()
        self.socket.close.assert_awaited_once()

    async def test_documented_partial_final_and_usage_are_normalised(self) -> None:
        """Consume utterance_idx and detected language without inventing a confidence score."""
        await self.provider.open()
        self.socket.recv.side_effect = [
            json.dumps({"event": "transcript.partial", "utterance_idx": 2, "text": "मत बताना", "language": "hi-IN"}),
            json.dumps({"event": "transcript.final", "utterance_idx": 2, "text": "OTP मत बताना", "language": "hi-IN"}),
            json.dumps({"event": "session.end", "request_id": "id", "audio_duration_s": "0.2"}),
        ]
        partial = await self.provider.receive()
        final = await self.provider.receive()
        ended = await self.provider.receive()
        self.assertEqual((partial.kind, partial.segment, partial.language), ("partial", 2, "hi-IN"))
        self.assertEqual(final.kind, "final")
        self.assertNotIn("OTP मत बताना", repr(final))
        self.assertEqual(ended.audio_seconds, 0.2)
        await self.provider.close()

    async def test_service_errors_never_expose_raw_messages(self) -> None:
        """Map failures using reviewed codes and omit diagnostics containing sensitive text."""
        await self.provider.open()
        self.socket.recv.return_value = json.dumps({"event": "error", "code": "invalid_subscription_key", "message": "synthetic-private-diagnostic"})
        with self.assertRaises(STTError) as error:
            await self.provider.receive()
        self.assertEqual(str(error.exception), "auth")
        self.assertNotIn("synthetic-private-diagnostic", str(error.exception))
        await self.provider.close()

    async def test_malformed_events_fail_safely(self) -> None:
        """Reject malformed transcripts and impossible billed durations before client delivery."""
        await self.provider.open()
        for data in ("not-json", {"event": "transcript.partial", "text": "missing index"}, {"event": "session.end", "audio_duration_s": "NaN"}):
            self.socket.recv.return_value = data if isinstance(data, str) else json.dumps(data)
            with self.subTest(data=data), self.assertRaisesRegex(STTError, "provider_protocol"):
                await self.provider.receive()
        await self.provider.close()

    async def test_handshake_retries_are_bounded_and_precede_audio(self) -> None:
        """Retry transient connection setup once without retaining or replaying audio."""
        self.connect.side_effect = [OSError("synthetic-private-diagnostic"), self.socket]
        with patch("app.speech.sarvam_provider.asyncio.sleep", new_callable=AsyncMock):
            await self.provider.open()
        self.assertEqual(self.connect.await_count, 2)
        self.socket.send.assert_not_awaited()
        await self.provider.close()

    async def test_missing_key_never_attempts_connection(self) -> None:
        """Keep local setup usable and return an actionable failure without an API call."""
        provider = SarvamStreamingSTT(replace(self.settings, sarvam_api_key=""))
        with self.assertRaisesRegex(STTError, "not_configured"):
            await provider.open()
        self.connect.assert_not_awaited()
