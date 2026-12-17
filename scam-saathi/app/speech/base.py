"""Define the small provider-neutral streaming STT boundary."""

from dataclasses import dataclass, field
from typing import Literal, Protocol


class STTError(Exception):
    """Carry only a reviewed error code, never a provider message or secret."""

    def __init__(self, code: str) -> None:
        """Retain the safe code for translated recovery on the client."""
        super().__init__(code)
        self.code = code


@dataclass(frozen=True)
class STTEvent:
    """Normalise provider data without retaining raw text in diagnostics."""

    kind: Literal["start", "partial", "final", "end"]
    segment: int = 0
    text: str = field(default="", repr=False)
    language: str | None = None
    audio_seconds: float | None = None


class StreamingSTT(Protocol):
    """Permit a future provider without coupling routes to its wire format."""

    async def open(self) -> None:
        """Open and authenticate the upstream connection."""
        ...

    async def send_audio(self, pcm: bytes) -> None:
        """Send one validated mono 16 kHz PCM16 frame."""
        ...

    async def receive(self) -> STTEvent:
        """Receive a normalised event or raise a safe STTError."""
        ...

    async def finish(self) -> None:
        """Request finalization while keeping the receiver alive."""
        ...

    async def close(self) -> None:
        """Release the provider socket on every exit path."""
        ...
