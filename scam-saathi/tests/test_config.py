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
        """Load the selected models without requiring unused provider credentials."""
        settings = load_settings()
        self.assertEqual(settings.openai_api_key, "")
        self.assertEqual(settings.gemini_api_key, "")
        self.assertEqual(settings.sarvam_api_key, "")
        self.assertEqual(settings.stt_provider, "sarvam")
        self.assertEqual(settings.stt_model, "saaras:v4")
        self.assertEqual(settings.reasoning_provider, "openai")
        self.assertEqual(settings.openai_model, "gpt-6.1-terra")
        self.assertEqual(settings.gemini_model, "gemini-3-flash-preview")

    def test_provider_credentials_are_independent(self) -> None:
        """Allow STT configuration without reasoning credentials and vice versa."""
        for variable in ("SARVAM_API_KEY", "OPENAI_API_KEY", "GEMINI_API_KEY"):
            with self.subTest(variable=variable), patch.dict(os.environ, {variable: "synthetic-secret"}):
                settings = load_settings()
                self.assertEqual(settings.openai_model, "gpt-6.1-terra")
                self.assertEqual(settings.gemini_model, "gemini-3-flash-preview")
                self.assertEqual(settings.stt_model, "saaras:v4")
                if variable == "SARVAM_API_KEY":
                    self.assertEqual(settings.openai_api_key, "")
                    self.assertEqual(settings.gemini_api_key, "")
                elif variable == "OPENAI_API_KEY":
                    self.assertEqual(settings.sarvam_api_key, "")
                    self.assertEqual(settings.gemini_api_key, "")
                else:
                    self.assertEqual(settings.sarvam_api_key, "")
                    self.assertEqual(settings.openai_api_key, "")

    def test_blank_model_settings_use_defaults(self) -> None:
        """Keep older blank model entries compatible with keyless setup."""
        with patch.dict(os.environ, {"STT_MODEL": " ", "OPENAI_MODEL": "", "GEMINI_MODEL": " ", "REASONING_PROVIDER": ""}):
            settings = load_settings()
            self.assertEqual(settings.stt_model, "saaras:v4")
            self.assertEqual(settings.reasoning_provider, "openai")
            self.assertEqual(settings.openai_model, "gpt-6.1-terra")
            self.assertEqual(settings.gemini_model, "gemini-3-flash-preview")

    def test_openai_model_is_configurable(self) -> None:
        """Permit explicit model overrides without making an API request."""
        with patch.dict(os.environ, {"OPENAI_MODEL": "synthetic-model-override", "REASONING_PROVIDER": "gemini", "GEMINI_MODEL": "synthetic-gemini"}):
            settings = load_settings()
            self.assertEqual(settings.openai_model, "synthetic-model-override")
            self.assertEqual(settings.reasoning_provider, "gemini")
            self.assertEqual(settings.gemini_model, "synthetic-gemini")

    def test_example_is_secret_free_and_loads_selected_models(self) -> None:
        """Keep the published template compatible with the real settings loader."""
        from dotenv import dotenv_values

        template = dotenv_values(Path(__file__).resolve().parent.parent / ".env.example")
        self.assertEqual(template["SARVAM_API_KEY"], "")
        self.assertEqual(template["OPENAI_API_KEY"], "")
        self.assertEqual(template["GEMINI_API_KEY"], "")
        self.assertEqual(template["STT_MODEL"], "saaras:v4")
        self.assertEqual(template["REASONING_PROVIDER"], "openai")
        self.assertEqual(template["OPENAI_MODEL"], "gpt-6.1-terra")
        self.assertEqual(template["GEMINI_MODEL"], "gemini-3-flash-preview")
        with patch.dict(os.environ, template, clear=True):
            self.assertEqual(load_settings().stt_provider, "sarvam")
            self.assertEqual(load_settings().reasoning_provider, template["REASONING_PROVIDER"])
            self.assertEqual(load_settings().openai_model, template["OPENAI_MODEL"])
            self.assertEqual(load_settings().gemini_model, template["GEMINI_MODEL"])

    def test_invalid_limits_fail(self) -> None:
        """Reject invalid limits before the backend starts accepting requests."""
        for name in ("MAX_AUDIO_SECONDS", "MAX_UPLOAD_BYTES", "SESSION_TTL_SECONDS"):
            for value in ("0", "-1", "invalid"):
                with self.subTest(name=name, value=value), patch.dict(os.environ, {name: value}):
                    with self.assertRaisesRegex(ValueError, name):
                        load_settings()

    def test_stream_origins_and_concurrency_are_bounded(self) -> None:
        """Reject wildcard/path origins and excessive single-process provider concurrency."""
        for origin in ("*", "https://*.invalid", "https://example.invalid/path", "https://example.invalid?token=value", ""):
            with self.subTest(origin=origin), patch.dict(os.environ, {"APP_ORIGINS": origin}):
                with self.assertRaisesRegex(ValueError, "APP_ORIGINS"):
                    load_settings()
        with patch.dict(os.environ, {"MAX_STREAMS": "9"}):
            with self.assertRaisesRegex(ValueError, "MAX_STREAMS"):
                load_settings()

    def test_provider_and_model_validation(self) -> None:
        """Reject obsolete providers and models unsupported by this configuration."""
        for provider in ("unknown", "vosk", "whisper", ""):
            with self.subTest(provider=provider), patch.dict(os.environ, {"STT_PROVIDER": provider}):
                with self.assertRaisesRegex(ValueError, "STT_PROVIDER"):
                    load_settings()
        with patch.dict(os.environ, {"STT_MODEL": "saaras:v3-realtime"}):
            with self.assertRaisesRegex(ValueError, "STT_MODEL"):
                load_settings()
        with patch.dict(os.environ, {"REASONING_PROVIDER": "unknown"}):
            with self.assertRaisesRegex(ValueError, "REASONING_PROVIDER"):
                load_settings()

    def test_secret_is_redacted_from_settings_repr(self) -> None:
        """Keep all synthetic API keys out of diagnostic representations."""
        with patch.dict(os.environ, {
            "OPENAI_API_KEY": "synthetic-openai-secret",
            "GEMINI_API_KEY": "synthetic-gemini-secret",
            "SARVAM_API_KEY": "synthetic-sarvam-secret",
        }):
            settings_repr = repr(load_settings())
            self.assertNotIn("synthetic-openai-secret", settings_repr)
            self.assertNotIn("synthetic-gemini-secret", settings_repr)
            self.assertNotIn("synthetic-sarvam-secret", settings_repr)

    def test_environment_overrides_dotenv(self) -> None:
        """Keep host-provided settings authoritative over local .env values."""
        from dotenv import load_dotenv

        with TemporaryDirectory() as temporary_directory:
            env_file = Path(temporary_directory) / ".env"
            env_file.write_text("MAX_AUDIO_SECONDS=12\n", encoding="utf-8")
            with patch.dict(os.environ, {"MAX_AUDIO_SECONDS": "30"}):
                load_dotenv(env_file)
                self.assertEqual(load_settings().max_audio_seconds, 30)
