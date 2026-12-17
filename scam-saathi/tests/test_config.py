"""Check configuration failures, environment precedence, and secret redaction."""

import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from app.config import load_settings


class ConfigurationTests(unittest.TestCase):
    """Exercise startup configuration without using real credentials."""

    def setUp(self) -> None:
        """Isolate tests from the developer's environment and local .env."""
        self.environment = patch.dict(os.environ, {}, clear=True)
        self.environment.start()
        self.addCleanup(self.environment.stop)
        self.dotenv = patch("app.config.load_dotenv")
        self.dotenv.start()
        self.addCleanup(self.dotenv.stop)

    def test_empty_credentials_allow_setup_only(self) -> None:
        """Allow the skeleton without requiring unused API or model access."""
        settings = load_settings()
        self.assertEqual(settings.openai_api_key, "")
        self.assertEqual(settings.vosk_hi_model_path, "")
        self.assertEqual(settings.vosk_en_model_path, "")

    def test_partial_credentials_fail_without_leaking_values(self) -> None:
        """Require both credential fields and keep errors free of their contents."""
        for variable in ("OPENAI_API_KEY", "OPENAI_MODEL"):
            with self.subTest(variable=variable), patch.dict(os.environ, {variable: "synthetic-secret"}):
                with self.assertRaisesRegex(ValueError, "Set both") as caught:
                    load_settings()
                self.assertNotIn("synthetic-secret", str(caught.exception))

    def test_invalid_limits_fail(self) -> None:
        """Reject invalid limits before the backend starts accepting requests."""
        for name in ("MAX_AUDIO_SECONDS", "MAX_UPLOAD_BYTES", "SESSION_TTL_SECONDS"):
            for value in ("0", "-1", "invalid"):
                with self.subTest(name=name, value=value), patch.dict(os.environ, {name: value}):
                    with self.assertRaisesRegex(ValueError, name):
                        load_settings()

    def test_provider_validation_and_inactive_paths(self) -> None:
        """Reject unknown providers while not requiring inactive model paths."""
        with patch.dict(os.environ, {"STT_PROVIDER": "unknown"}):
            with self.assertRaisesRegex(ValueError, "STT_PROVIDER"):
                load_settings()
        with patch.dict(os.environ, {"STT_PROVIDER": "whisper"}):
            self.assertEqual(load_settings().vosk_hi_model_path, "")

    def test_secret_is_redacted_from_settings_repr(self) -> None:
        """Keep a synthetic API key out of diagnostic representations."""
        with patch.dict(os.environ, {"OPENAI_API_KEY": "synthetic-secret", "OPENAI_MODEL": "test"}):
            self.assertNotIn("synthetic-secret", repr(load_settings()))

    def test_environment_overrides_dotenv(self) -> None:
        """Keep host-provided settings authoritative over local .env values."""
        from dotenv import load_dotenv

        with TemporaryDirectory() as temporary_directory:
            env_file = Path(temporary_directory) / ".env"
            env_file.write_text("MAX_AUDIO_SECONDS=12\n", encoding="utf-8")
            with patch.dict(os.environ, {"MAX_AUDIO_SECONDS": "30"}):
                load_dotenv(env_file)
                self.assertEqual(load_settings().max_audio_seconds, 30)
