"""Keep synthetic recognition scoring deterministic and preserve Hindi combining marks."""

import unittest

from scripts.check_sarvam import words, word_error_rate


class MeasurementTests(unittest.TestCase):
    """Validate scoring without using a real provider or retaining recordings."""

    def test_normalisation_preserves_hindi_and_negation(self) -> None:
        """Hindi vowel marks and negated instructions must survive tokenisation intact."""
        self.assertEqual(words("OTP किसी को मत बताना।"), ["otp", "किसी", "को", "मत", "बताना"])
        self.assertEqual(word_error_rate("Never share an OTP.", "never share an OTP"), 0)
        self.assertGreater(word_error_rate("OTP किसी को मत बताना", "OTP किसी को बताना"), 0)

    def test_insertions_and_deletions_affect_wer(self) -> None:
        """Do not report perfect transcription when a critical negative word is missing."""
        self.assertEqual(word_error_rate("never share OTP", "share OTP"), 1 / 3)
        self.assertEqual(word_error_rate("share OTP", "never share OTP"), 1 / 2)
        with self.assertRaises(ValueError):
            word_error_rate("", "some speech")
