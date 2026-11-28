import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from fastapi import HTTPException
import httpx

from app.api.routes.speech import SpeechRequest, _generate_speech


def settings():
    return SimpleNamespace(
        xtts_service_url="http://127.0.0.1:8003",
        xtts_speaker_wav="models/my_voice.wav",
        xtts_connect_timeout=5.0,
        xtts_read_timeout=180.0,
    )


class SpeechTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        emotion_patcher = patch(
            "app.api.routes.speech._detect_source_emotion",
            return_value="Neutral",
        )
        emotion_patcher.start()
        self.addCleanup(emotion_patcher.stop)

    async def test_english_request_routes_to_xtts(self):
        response = httpx.Response(200, content=b"RIFF-test", request=httpx.Request("POST", "http://test"))
        client = AsyncMock()
        client.__aenter__.return_value.post = AsyncMock(return_value=response)
        with patch("app.api.routes.speech.get_settings", return_value=settings()), \
             patch("app.api.routes.speech.resolve_speaker_path", return_value=__import__("pathlib").Path("voice.wav")), \
             patch("app.api.routes.speech.httpx.AsyncClient", return_value=client):
            audio = await _generate_speech(SpeechRequest(text="Hello VOXNOVA"))
        self.assertEqual(audio, b"RIFF-test")
        body = client.__aenter__.return_value.post.await_args.kwargs["json"]
        self.assertEqual(body["language"], "en")

    async def test_hindi_request_routes_to_xtts(self):
        response = httpx.Response(200, content=b"RIFF-test", request=httpx.Request("POST", "http://test"))
        client = AsyncMock()
        client.__aenter__.return_value.post = AsyncMock(return_value=response)
        with patch("app.api.routes.speech.get_settings", return_value=settings()), \
             patch("app.api.routes.speech.resolve_speaker_path", return_value=__import__("pathlib").Path("voice.wav")), \
             patch("app.api.routes.speech.httpx.AsyncClient", return_value=client):
            await _generate_speech(SpeechRequest(text="नमस्ते"))
        body = client.__aenter__.return_value.post.await_args.kwargs["json"]
        self.assertEqual(body["language"], "hi")

    async def test_telugu_is_explicitly_unsupported(self):
        with patch("app.api.routes.speech.get_settings", return_value=settings()):
            with self.assertRaises(HTTPException) as raised:
                await _generate_speech(SpeechRequest(text="ఇది మంచి రోజు.", target_language="Telugu"))
        self.assertEqual(raised.exception.status_code, 422)
        self.assertIn("Telugu", raised.exception.detail)

    async def test_xtts_unavailable(self):
        client = AsyncMock()
        client.__aenter__.return_value.post.side_effect = httpx.ConnectError("offline")
        with patch("app.api.routes.speech.get_settings", return_value=settings()), \
             patch("app.api.routes.speech.resolve_speaker_path", return_value=__import__("pathlib").Path("voice.wav")), \
             patch("app.api.routes.speech.httpx.AsyncClient", return_value=client):
            with self.assertRaises(HTTPException) as raised:
                await _generate_speech(SpeechRequest(text="Hello"))
        self.assertEqual(raised.exception.status_code, 502)

    def test_empty_and_oversized_input(self):
        with self.assertRaises(ValueError):
            SpeechRequest(text="   ")
        with self.assertRaises(ValueError):
            SpeechRequest(text="x" * 5001)

    def test_invalid_target_language(self):
        with self.assertRaises(ValueError):
            SpeechRequest(text="Hello", target_language="French")


if __name__ == "__main__":
    unittest.main()
