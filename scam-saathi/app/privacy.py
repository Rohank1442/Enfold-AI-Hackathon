"""Minimise sensitive values in captions without changing negation or risk keywords."""

import re

CONTACT = re.compile(r"https?://\S+|www\.\S+|[\w.+-]+@[\w.-]+", re.IGNORECASE)
NUMBERS = re.compile(r"\d(?:[\d\s+().-]*\d)?")
SPOKEN_NUMBER = re.compile(
    r"(?<!\w)(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|"
    r"शून्य|एक|दो|तीन|चार|पाँच|पांच|छह|सात|आठ|नौ|दस)(?!\w)", re.IGNORECASE,
)
SECRET_VALUE = re.compile(
    r"(?P<label>\b(?:OTP|PIN|CVV|password|passcode)\b|पासवर्ड|पिन)"
    r"\s*(?:is|was|:|=|है|था)\s*(?P<value>[^.!?।;\n]{1,160})", re.IGNORECASE,
)
NEGATIONS = {"not", "no", "never", "don't", "नहीं", "मत", "न", "मतलब"}


def mask_transcript(text: str) -> str:
    """Conservatively hide common identifiers; this is not guaranteed anonymisation."""
    def hide_value(match: re.Match) -> str:
        """Keep secret labels and negation while discarding an explicit secret value."""
        negation = " ".join(word for word in match["value"].split() if word.lower() in NEGATIONS)
        return f"{match['label']} {negation} •••".replace("  ", " ")

    masked = SECRET_VALUE.sub(hide_value, text)
    masked = CONTACT.sub("•••", masked)
    masked = NUMBERS.sub("•••", masked)
    return SPOKEN_NUMBER.sub("•••", masked)
