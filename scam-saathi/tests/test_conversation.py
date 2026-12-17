"""Check final-turn gating, privacy, isolation, stale decisions, and question limits."""

import asyncio
import unittest

from pydantic import ValidationError

from app.assessment import AssessmentError, Decision
from app.conversation import Conversation


def decision(kind="result"):
    """Build a safe synthetic decision without actual model inference."""
    return Decision(kind=kind, risk_level="unknown", indicators=[], explanation="Identity is unverified.",
                    recommended_action="VERIFY_INDEPENDENTLY", verdict="not_sure" if kind == "result" else None,
                    question="Did they request payment?" if kind == "follow_up" else None)


class FakeReasoner:
    """Capture only masked adapter inputs for deterministic service checks."""

    def __init__(self, kind="result"):
        """Set the requested synthetic output and an input ledger."""
        self.kind, self.calls = kind, []

    async def assess(self, text, language, questions):
        """Return a predictable structured decision without external calls."""
        self.calls.append((text, language, questions))
        return decision(self.kind), {"reasoning_ms": 0}


class ConversationTests(unittest.IsolatedAsyncioTestCase):
    """Exercise service boundaries independently of the browser and API account."""

    async def test_consent_and_final_gate(self):
        """No partial or duplicate final may trigger repeated model requests."""
        with self.assertRaises(AssessmentError):
            Conversation("en-IN", False)
        context, model = Conversation("en-IN", True), FakeReasoner()
        context.update("a", 1, "Caller requested OTP", False)
        self.assertIsNone(await context.assess_turn(model))
        context.update("a", 2, "Caller requested OTP", True)
        self.assertEqual((await context.assess_turn(model))["verdict"], "not_sure")
        self.assertIsNone(await context.assess_turn(model))
        self.assertEqual(len(model.calls), 1)

    async def test_privacy_language_and_negation(self):
        """Mask digit/spoken secrets and explicit identity while retaining negation."""
        context, model = Conversation("hi-IN", True), FakeReasoner()
        context.update("a", 1, "Do not share OTP १२३४५६. My name is Fictional Person.", True)
        await context.assess_turn(model)
        text, language, _ = model.calls[0]
        self.assertNotIn("१२३४५६", text)
        self.assertNotIn("Fictional Person", text)
        self.assertIn("not", text)
        self.assertEqual(language, "hi-IN")
        context.close()
        self.assertFalse(context.segments)

    async def test_two_questions_then_conservative_result(self):
        """A third model question is replaced locally without a retry loop."""
        context, model = Conversation("en-IN", True), FakeReasoner("follow_up")
        for index in range(3):
            context.update(str(index), 1, "Caller details remain unclear", True)
            result = await context.assess_turn(model)
        self.assertEqual(context.questions, 2)
        self.assertEqual(result["verdict"], "not_sure")

    async def test_stale_response_and_expiry(self):
        """Changing context during inference prevents an obsolete decision commit."""
        context = Conversation("en-IN", True)
        class RevisingReasoner:
            """Revise context while simulating a pending API call."""
            async def assess(self, text, language, questions):
                """Introduce late negation before returning the older verdict."""
                context.update("b", 1, "They did not request payment", True)
                return decision(), {}
        context.update("a", 1, "A caller mentioned payment", True)
        self.assertIsNone(await context.assess_turn(RevisingReasoner()))
        context.updated -= 901
        with self.assertRaises(AssessmentError):
            context.check()
        self.assertFalse(context.segments)

    async def test_limits_and_independent_checks(self):
        """Bound context and keep separately constructed checks isolated."""
        a, b = Conversation("en-IN", True), Conversation("hi-IN", True)
        a.update("a", 1, "Synthetic caller", True)
        self.assertFalse(b.segments)
        with self.assertRaises(AssessmentError):
            a.update("b", 1, "x" * 4001, True)

    async def test_schema_and_missing_key(self):
        """Reject contradictory advice, secret requests, and unconfigured providers."""
        for changes in ({"verdict":"looks_safe"}, {"explanation":"Visit https://example.invalid"},
                        {"kind":"follow_up", "verdict":None, "question":"What is your OTP?"}):
            with self.assertRaises(ValidationError):
                Decision.model_validate({**decision().model_dump(), **changes})
