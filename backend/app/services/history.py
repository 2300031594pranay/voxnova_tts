import logging
import uuid
from pathlib import Path

from sqlalchemy.exc import SQLAlchemyError

from app.core.database import database_is_configured, get_session_factory
from app.models.history import SpeechHistory
from app.schemas.history import HistoryRead

logger = logging.getLogger("voxnova.history")
BACKEND_ROOT = Path(__file__).resolve().parents[2]
GENERATED_AUDIO_ROOT = (BACKEND_ROOT / "models" / "generated_audio").resolve()


def resolve_audio_path(audio_path: str | None) -> Path | None:
    if not audio_path:
        return None
    candidate = (BACKEND_ROOT / audio_path).resolve()
    if GENERATED_AUDIO_ROOT not in candidate.parents or candidate.suffix.lower() != ".wav":
        return None
    return candidate


def history_response(record: SpeechHistory) -> HistoryRead:
    audio_file = resolve_audio_path(record.audio_path)
    audio_url = f"/api/history/{record.id}/audio" if audio_file and audio_file.is_file() else None
    return HistoryRead.model_validate(record).model_copy(update={"audio_url": audio_url})


def create_generation_history(
    *,
    audio: bytes,
    input_text: str,
    language: str,
    translated_text: str | None,
    emotion: str | None,
    voice: str,
) -> None:
    if not database_is_configured():
        return

    GENERATED_AUDIO_ROOT.mkdir(parents=True, exist_ok=True)
    audio_file = GENERATED_AUDIO_ROOT / f"{uuid.uuid4().hex}.wav"
    audio_path = audio_file.relative_to(BACKEND_ROOT).as_posix()
    audio_file.write_bytes(audio)

    try:
        with get_session_factory()() as db:
            db.add(
                SpeechHistory(
                    input_text=input_text,
                    language=language,
                    translated_text=translated_text,
                    emotion=emotion,
                    voice=voice,
                    audio_path=audio_path,
                )
            )
            db.commit()
    except SQLAlchemyError:
        audio_file.unlink(missing_ok=True)
        logger.exception("Could not save generated speech history")
        raise


def remove_generated_audio(audio_path: str | None) -> None:
    audio_file = resolve_audio_path(audio_path)
    if audio_file and audio_file.is_file():
        try:
            audio_file.unlink()
        except OSError:
            logger.exception("Could not remove generated audio file %s", audio_file)
