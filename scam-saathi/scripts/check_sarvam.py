"""Measure one consented synthetic PCM WAV against Sarvam without saving raw results."""

import argparse
import asyncio
import json
from pathlib import Path
import sys
import time
import unicodedata
import wave

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.config import load_settings
from app.speech.base import STTError
from app.speech.sarvam_provider import SarvamStreamingSTT


def words(text: str) -> list[str]:
    """Use a documented basic whitespace/punctuation normaliser without removing negation."""
    cleaned = "".join(" " if unicodedata.category(character)[0] in {"P", "S"} else character for character in text.casefold())
    return cleaned.split()


def word_error_rate(reference: str, actual: str) -> float:
    """Calculate edit distance per reference word; script equivalence is not inferred."""
    expected, observed = words(reference), words(actual)
    if not expected:
        raise ValueError("Reference text must contain words.")
    previous = list(range(len(observed) + 1))
    for row, expected_word in enumerate(expected, 1):
        current = [row]
        for column, observed_word in enumerate(observed, 1):
            current.append(min(current[-1] + 1, previous[column] + 1, previous[column - 1] + (expected_word != observed_word)))
        previous = current
    return previous[-1] / len(expected)


async def measure(args: argparse.Namespace) -> dict:
    """Stream a bounded permitted fixture and return aggregate metrics only."""
    if not args.consent:
        raise ValueError("Use --consent only for synthetic or explicitly permitted audio to send to Sarvam.")
    settings = load_settings()
    reference = args.reference.read_text(encoding="utf-8-sig")
    if not words(reference) or len(reference) > 4000:
        raise ValueError("Supply a nonempty synthetic reference of at most 4000 characters.")
    provider = SarvamStreamingSTT(settings)
    first_sent = None
    stopped_at = None
    first_partial = None
    final_at = None
    final_text: dict[int, str] = {}
    partial_count = 0
    billed_seconds = None

    with wave.open(str(args.audio), "rb") as audio:
        if (audio.getnchannels(), audio.getsampwidth(), audio.getframerate(), audio.getcomptype()) != (1, 2, 16000, "NONE"):
            raise ValueError("Audio must be uncompressed mono 16 kHz signed PCM16 WAV; do not rename compressed audio.")
        duration = audio.getnframes() / 16000
        if not 0 < duration <= min(45, settings.max_audio_seconds):
            raise ValueError("Audio must be nonempty and within the configured 45-second turn limit.")

        async def send_audio() -> None:
            """Pace fixture frames as live audio rather than an offline file upload."""
            nonlocal first_sent, stopped_at
            first_sent = time.monotonic()
            sent_frames = 0
            while pcm := audio.readframes(1600):
                await provider.send_audio(pcm)
                sent_frames += len(pcm) // 2
                await asyncio.sleep(max(0, first_sent + sent_frames / 16000 - time.monotonic()))
            stopped_at = time.monotonic()
            await provider.finish()

        async def receive() -> None:
            """Keep raw text transiently for scoring; never print provider content or errors."""
            nonlocal first_partial, final_at, partial_count, billed_seconds
            while True:
                event = await provider.receive()
                if event.kind == "partial" and event.text.strip():
                    partial_count += 1
                    if first_partial is None and first_sent is not None:
                        first_partial = (time.monotonic() - first_sent) * 1000
                if event.kind == "final":
                    final_text[event.segment] = event.text
                    final_at = time.monotonic()
                if event.kind == "end":
                    if stopped_at is None:
                        raise STTError("network")
                    billed_seconds = event.audio_seconds
                    return

        tasks = []
        try:
            await provider.open()
            async with asyncio.timeout(duration + 15):
                tasks = [asyncio.create_task(send_audio()), asyncio.create_task(receive())]
                await asyncio.gather(*tasks)
            if not any(text.strip() for text in final_text.values()):
                raise STTError("empty")
            return {
                "group": args.group, "model": settings.stt_model, "stream_type": "balanced", "mode": "transcribe",
                "audio_seconds": duration, "billed_audio_seconds": billed_seconds,
                "first_partial_ms": round(first_partial, 1) if first_partial is not None else None,
                "finalization_ms": round(max(0, final_at - stopped_at) * 1000, 1),
                "partial_events": partial_count,
                "wer": round(word_error_rate(reference, " ".join(final_text[index] for index in sorted(final_text))), 4),
                "normalisation": "casefold; Unicode punctuation/symbols removed; combining marks preserved; whitespace tokens; no transliteration",
            }
        finally:
            for task in tasks:
                task.cancel()
            await asyncio.gather(*tasks, return_exceptions=True)
            await provider.close()
            final_text.clear()


def main() -> None:
    """Require developer consent and emit safe JSON instead of raw transcripts/keys."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--audio", type=Path, required=True)
    parser.add_argument("--reference", type=Path, required=True)
    parser.add_argument("--group", choices=["hi", "en", "hinglish"], required=True)
    parser.add_argument("--consent", action="store_true")
    args = parser.parse_args()
    try:
        print(json.dumps(asyncio.run(measure(args)), ensure_ascii=False))
    except STTError as error:
        print(json.dumps({"error": error.code}))
        raise SystemExit(1) from None
    except (ValueError, OSError, TimeoutError):
        print(json.dumps({"error": "Check fixture format, reference, configuration, or connection; no raw content logged."}))
        raise SystemExit(1) from None


if __name__ == "__main__":
    main()
