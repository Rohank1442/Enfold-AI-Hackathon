"""Smoke-check actual HTTP responses from a temporary Stage 00 server."""

import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
from urllib.error import URLError
from urllib.request import urlopen

PROJECT_ROOT = Path(__file__).resolve().parent.parent
BASE_URL = "http://127.0.0.1:8001"


def read_response(path: str) -> bytes:
    """Require a successful response from the local smoke-test server."""
    with urlopen(BASE_URL + path, timeout=2) as response:
        assert response.status == 200
        return response.read()


def verify_http() -> None:
    """Check health, the React document, its assets, and the route boundary."""
    health = json.loads(read_response("/api/health"))
    assert health == {
        "status": "ok",
        "assessment_configured": False,
        "assessment_available": False,
        "transcription_available": False,
        "transcription_configured": False,
    }, health
    page = read_response("/").decode()
    assert "<title>Scam Saathi</title>" in page
    assets = re.findall(r'/assets/[^" ]+', page)
    assert len(assets) == 2
    for asset in assets:
        assert read_response(asset)
    worklets = list((PROJECT_ROOT / "app" / "static" / "assets").glob("capture.worklet-*.js"))
    assert len(worklets) == 1, "Build the Stage 02 audio worklet first."
    assert b"registerProcessor" in read_response(f"/assets/{worklets[0].name}")
    schema = json.loads(read_response("/openapi.json"))
    assert set(schema["paths"]) == {"/", "/api/health"}
    print("PASS: health, React document, JS/CSS/worklet assets, and HTTP route boundary")


def main() -> None:
    """Start an isolated server, run checks, and terminate it even on failure."""
    # Empty credentials keep this local check independent of API access.
    environment = dict(os.environ, SARVAM_API_KEY="", OPENAI_API_KEY="", STT_MODEL="saaras:v4", OPENAI_MODEL="gpt-6.1-terra")
    process = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8001"],
        cwd=PROJECT_ROOT,
        env=environment,
    )
    try:
        for attempt in range(80):
            if process.poll() is not None:
                raise RuntimeError("Smoke-test server exited before readiness; check port 8001.")
            try:
                read_response("/api/health")
                break
            except URLError:
                time.sleep(0.1)
        else:
            raise RuntimeError("Smoke-test server readiness timed out.")
        verify_http()
    finally:
        process.terminate()
        process.wait(timeout=10)


if __name__ == "__main__":
    main()
