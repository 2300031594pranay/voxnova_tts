import unittest
import uuid
from pathlib import Path
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import get_db
from app.main import app
from app.models.history import Base
from app.services import history as history_service


class HistoryApiTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        self.session_factory = sessionmaker(bind=self.engine, autoflush=False, autocommit=False)
        Base.metadata.create_all(bind=self.engine)

        def get_test_db():
            db = self.session_factory()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = get_test_db
        self.client = TestClient(app)
        self.client.__enter__()
        self.addCleanup(self.client.__exit__, None, None, None)
        self.addCleanup(app.dependency_overrides.clear)
        self.addCleanup(self.engine.dispose)

    def create_record(self, **overrides):
        payload = {
            "input_text": "Hello VOXNOVA",
            "language": "English",
            "translated_text": "Hello VOXNOVA",
            "emotion": "Joy",
            "voice": "Default AI Voice",
        }
        payload.update(overrides)
        return self.client.post("/api/history", json=payload)

    def test_create_list_and_get_history_newest_first(self):
        first = self.create_record(input_text="First")
        second = self.create_record(input_text="Second")

        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 201)
        self.assertEqual(self.client.get("/api/history").json()[0]["input_text"], "Second")
        fetched = self.client.get(f"/api/history/{first.json()['id']}")
        self.assertEqual(fetched.status_code, 200)
        self.assertEqual(fetched.json()["emotion"], "Joy")

    def test_delete_single_and_clear_history(self):
        first = self.create_record()
        second = self.create_record()

        deleted = self.client.delete(f"/api/history/{first.json()['id']}")
        self.assertEqual(deleted.status_code, 200)
        self.assertEqual(self.client.get(f"/api/history/{first.json()['id']}").status_code, 404)

        cleared = self.client.delete("/api/history")
        self.assertEqual(cleared.status_code, 200)
        self.assertEqual(cleared.json()["count"], 1)
        self.assertEqual(self.client.get(f"/api/history/{second.json()['id']}").status_code, 404)

    def test_audio_is_playable_and_deleted_with_its_record(self):
        file_name = f"history-test-{uuid.uuid4().hex}.wav"
        audio_file = history_service.GENERATED_AUDIO_ROOT / file_name
        audio_file.parent.mkdir(parents=True, exist_ok=True)
        audio_file.write_bytes(b"RIFF-test-audio")
        self.addCleanup(lambda: audio_file.unlink(missing_ok=True))
        audio_path = audio_file.relative_to(history_service.BACKEND_ROOT).as_posix()

        response = self.create_record(audio_path=audio_path)
        audio_url = response.json()["audio_url"]
        played = self.client.get(audio_url)

        self.assertEqual(played.status_code, 200)
        self.assertEqual(played.content, b"RIFF-test-audio")
        self.client.delete(f"/api/history/{response.json()['id']}")
        self.assertFalse(audio_file.exists())

    def test_successful_speech_generation_is_saved(self):
        generated_dir = history_service.GENERATED_AUDIO_ROOT / f"test-{uuid.uuid4().hex}"
        speech_payload = {
            "text": "नमस्ते",
            "source_text": "Hello",
            "target_language": "Hindi",
            "emotion": "Warm",
            "voice_id": "custom-voice",
            "voice_name": "My Voice",
        }
        with patch("app.api.routes.speech._generate_speech_with_emotion", new=AsyncMock(return_value=(b"RIFF-test", "Warm"))), \
             patch("app.services.history.database_is_configured", return_value=True), \
             patch("app.services.history.get_session_factory", return_value=self.session_factory), \
             patch.object(history_service, "GENERATED_AUDIO_ROOT", generated_dir):
            generated = self.client.post("/api/speech/generate", json=speech_payload)
            self.assertEqual(generated.status_code, 200)
            saved = self.client.get("/api/history").json()[0]
            audio_response = self.client.get(saved["audio_url"])

        self.assertEqual(saved["input_text"], "Hello")
        self.assertEqual(saved["translated_text"], "नमस्ते")
        self.assertEqual(saved["language"], "Hindi")
        self.assertEqual(saved["emotion"], "Warm")
        self.assertEqual(saved["voice"], "My Voice")
        self.assertEqual(audio_response.content, b"RIFF-test")
        audio_file = generated_dir / Path(saved["audio_path"]).name
        audio_file.unlink(missing_ok=True)
        generated_dir.rmdir()


if __name__ == "__main__":
    unittest.main()
