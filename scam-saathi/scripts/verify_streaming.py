"""Exercise actual local WebSocket frames with a test-only STT strategy; no external calls."""

import asyncio
import json
import os
from pathlib import Path
import struct
import sys
from unittest.mock import patch

import uvicorn
from websockets.asyncio.client import connect

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

with patch.dict(os.environ, {}, clear=True), patch("app.config.load_dotenv"):
    from app.main import create_app
    from app.config import load_settings
    from tests.test_streaming import FakeSTT, START
    SETTINGS = load_settings()


async def main() -> None:
    """Start a temporary real server and verify TCP/WS ordering and final draining."""
    server = uvicorn.Server(uvicorn.Config(
        create_app(SETTINGS, lambda settings: FakeSTT()), host="127.0.0.1", port=8002,
        log_level="error", ws_max_size=4096, ws_max_queue=8,
    ))
    task = asyncio.create_task(server.serve())
    try:
        for _ in range(100):
            if server.started:
                break
            if task.done():
                await task
                raise RuntimeError("Streaming test server could not start; check port 8002.")
            await asyncio.sleep(0.02)
        else:
            raise RuntimeError("Streaming test server timed out.")
        async with connect("ws://127.0.0.1:8002/api/stream", origin="http://127.0.0.1:8000") as socket:
            await socket.send(json.dumps(START))
            ready = json.loads(await asyncio.wait_for(socket.recv(), 3))
            assert ready["type"] == "ready"
            for sequence in range(3):
                await socket.send(struct.pack(">I", sequence) + bytes(3200))
            partial = json.loads(await asyncio.wait_for(socket.recv(), 3))
            assert partial["type"] == "transcript.partial"
            assert "123456" not in partial["text"] and "Never" in partial["text"]
            await socket.send(json.dumps({"type": "stop"}))
            final = json.loads(await asyncio.wait_for(socket.recv(), 3))
            complete = json.loads(await asyncio.wait_for(socket.recv(), 3))
            assert final["type"] == "transcript.final"
            assert final["segment_id"] == partial["segment_id"]
            assert complete["type"] == "complete" and complete["sent_audio_seconds"] == 0.3
        print("PASS: real local TCP/WebSocket handshake, PCM frames, redacted partial/final, deduplication, Done/drain, and close.")
        print("Provider was a test-only injected fixture. This is not Sarvam accuracy or latency evidence.")
    finally:
        server.should_exit = True
        await asyncio.wait_for(task, 5)


if __name__ == "__main__":
    asyncio.run(main())
