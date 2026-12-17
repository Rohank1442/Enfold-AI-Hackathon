"""Own bounded masked context and final-turn reasoning without exposing it as a route."""

import asyncio
import re
import time
from uuid import uuid4
from typing import Protocol

from app.assessment import AssessmentError, Decision
from app.actions import ACTIONS
from app.privacy import mask_transcript

IDENTITY = re.compile(r"(?:my name is|my address is|मेरा नाम|मेरा पता)\s*[^.!?।\n]+", re.IGNORECASE)


class Reasoner(Protocol):
    """Allow test injection without coupling conversation rules to the SDK."""

    async def assess(self, text: str, language: str, questions: int) -> tuple[Decision, dict]:
        """Assess only a bounded masked snapshot."""
        ...


class Conversation:
    """Keep one check in memory, with explicit OpenAI consent and a two-question cap."""

    def __init__(self, language: str, consent: bool, ttl: int = 900) -> None:
        """Start a fresh isolated check; consent must include masked OpenAI processing."""
        if language not in {"hi-IN", "en-IN"} or consent is not True or ttl <= 0:
            raise AssessmentError("consent")
        self.language = language
        self.ttl = ttl
        self.updated = time.monotonic()
        self.segments: dict[str, tuple[int, str, bool]] = {}
        self.revision = 0
        self.questions = 0
        self.completed = False
        self.closed = False
        self.last_assessed = -1
        self.lock = asyncio.Lock()

    def check(self) -> None:
        """Expire lazily before access and release all content on expiry."""
        if self.closed or time.monotonic() - self.updated > self.ttl:
            self.close()
            raise AssessmentError("expired")

    def update(self, segment: str, revision: int, text: str, final: bool) -> bool:
        """Replace revisions, mask before retention, and ignore duplicate committed finals."""
        self.check()
        if self.completed:
            raise AssessmentError("completed")
        if not segment or len(segment) > 100 or type(revision) is not int or revision < 1 or len(text) > 4000:
            raise AssessmentError("context_limit")
        old = self.segments.get(segment)
        if old and (old[2] or revision <= old[0]):
            return False
        masked = IDENTITY.sub("•••", mask_transcript(text)).strip()
        proposed = dict(self.segments)
        proposed[segment] = (revision, masked, final)
        if len(proposed) > 128 or sum(len(item[1]) for item in proposed.values()) > 12000:
            raise AssessmentError("context_limit")
        self.segments = proposed
        # Re-mask joined content so a label ending one segment can mask the next value.
        self.revision += 1
        self.updated = time.monotonic()
        return True

    async def assess_turn(self, reasoner: Reasoner) -> dict | None:
        """Gate on finalised turns only; serialise requests and discard superseded results."""
        async with self.lock:
            self.check()
            if self.completed or self.revision == self.last_assessed:
                return None
            if not self.segments or any(not item[2] for item in self.segments.values()):
                return None
            text = IDENTITY.sub("•••", mask_transcript(" ".join(item[1] for item in self.segments.values()))).strip()
            if not text or not re.search(r"[a-zA-Z\u0900-\u097f]", text):
                raise AssessmentError("empty")
            revision = self.revision
            decision, metrics = await reasoner.assess(text, self.language, self.questions)
            self.check()
            if revision != self.revision:
                return None
            # This entry point only commits end-of-turn results or clarification.
            if decision.kind == "warning":
                raise AssessmentError("invalid_response")
            if decision.kind == "follow_up" and self.questions >= 2:
                decision = Decision(kind="result", risk_level="unknown", indicators=[],
                    explanation="पूरी जानकारी से पुष्टि नहीं हो सकी।" if self.language == "hi-IN" else "There is not enough information to confirm.",
                    recommended_action="VERIFY_INDEPENDENTLY", verdict="not_sure", question=None)
            self.last_assessed = revision
            self.questions += decision.kind == "follow_up"
            self.completed = decision.kind == "result"
            return {"decision_id": str(uuid4()), "context_revision": revision,
                    **decision.model_dump(), "action_text": ACTIONS[self.language][decision.recommended_action], "metrics": metrics}

    def close(self) -> None:
        """Withdraw consent and discard retained content immediately."""
        self.segments.clear()
        self.closed = True
