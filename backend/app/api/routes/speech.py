
from pathlib import Path

import httpx
from fastapi import APIRouter, HTTPException, Response, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import get_settings
from app.api.routes.voices import resolve_voice_path
from app.services.history import create_generation_history


router = APIRouter(tags=["speech"])

BACKEND_ROOT = Path(__file__).resolve().parents[3]

XTTS_LANGUAGES = {
    "English": "en",
    "Hindi": "hi",
}


def normalize_language(value: object) -> str | None:
    if not isinstance(value, str):
        return None

    normalized = value.strip().lower().replace("-", "_").replace(" ", "_")

    aliases = {
        "en": "English",
        "eng": "English",
        "eng_latin": "English",
        "english": "English",
        "hi": "Hindi",
        "hin": "Hindi",
        "hin_deva": "Hindi",
        "hindi": "Hindi",
        "te": "Telugu",
        "tel": "Telugu",
        "tel_telu": "Telugu",
        "telugu": "Telugu",
    }

    return aliases.get(normalized)


def detect_text_language(text: str) -> str:
    for character in text:
        codepoint = ord(character)

        if 0x0C00 <= codepoint <= 0x0C7F:
            return "Telugu"

    for character in text:
        codepoint = ord(character)

        if 0x0900 <= codepoint <= 0x097F:
            return "Hindi"

    return "English"


def resolve_speaker_path(settings, voice_id: str | None = None) -> Path:
    if voice_id:
        return resolve_voice_path(voice_id)

    configured_path = Path(settings.xtts_speaker_wav).expanduser()

    if not configured_path.is_absolute():
        configured_path = BACKEND_ROOT / configured_path

    resolved = configured_path.resolve()
    voice_root = (BACKEND_ROOT / "models").resolve()

    if voice_root not in resolved.parents:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Configured reference voice is outside the approved voice directory",
        )

    if not resolved.is_file():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Reference voice is missing",
        )

    return resolved


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=5000)
    voice_id: str | None = None
    voice_name: str | None = Field(default=None, max_length=255)
    emotion: str | None = Field(default=None, max_length=64)
    source_text: str | None = None
    target_language: str | None = None

    @field_validator("text")
    @classmethod
    def validate_text(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("text must not be empty")

        if len(value) > 5000:
            raise ValueError("text exceeds maximum length")

        return value

    @field_validator("voice_id")
    @classmethod
    def validate_voice_id(cls, value: str | None) -> str | None:
        if value is None:
            return None

        value = value.strip()

        if not value:
            raise ValueError("voice_id must not be empty")

        return value

    @field_validator("voice_name", "emotion")
    @classmethod
    def validate_optional_metadata(cls, value: str | None) -> str | None:
        if value is None:
            return None

        value = value.strip()

        if not value:
            return None

        return value

    @field_validator("source_text")
    @classmethod
    def validate_source_text(cls, value: str | None) -> str | None:
        if value is None:
            return None

        value = value.strip()

        if not value:
            raise ValueError("source_text must not be empty")

        if len(value) > 5000:
            raise ValueError("source_text exceeds maximum length")

        return value

    @field_validator("target_language")
    @classmethod
    def validate_target_language(cls, value: str | None) -> str | None:
        if value is None:
            return None

        language = normalize_language(value)

        if language is None:
            raise ValueError(
                "target_language must be English, Hindi, or Telugu"
            )

        return language


def route_language(payload: SpeechRequest) -> str:
    if payload.target_language:
        return payload.target_language

    return detect_text_language(payload.text)


def _detect_source_emotion(source_text: str) -> str:
    try:
        from app.api.routes.emotion import _call_emotion_worker

        result = _call_emotion_worker({"text": source_text})

        return (
            result.get("emotion", "Neutral")
            if isinstance(result, dict)
            else "Neutral"
        )

    except Exception:
        return "Neutral"


async def _generate_speech_with_emotion(
    payload: SpeechRequest,
) -> tuple[bytes, str]:

    emotion = payload.emotion or _detect_source_emotion(
        payload.source_text or payload.text
    )

    settings = get_settings()
    language = route_language(payload)

    # Telugu uses IndicF5
    if language == "Telugu":

        url = (
            f"{settings.indicf5_service_url.rstrip('/')}/generate"
        )

        provider_body = {
            "text": payload.text
        }

        connect_timeout = settings.indicf5_connect_timeout
        read_timeout = settings.indicf5_read_timeout

        service_name = "IndicF5"

    # English and Hindi use XTTS-v2
    else:

        language_code = XTTS_LANGUAGES.get(language)

        if language_code is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Speech generation does not support language: {language}",
            )

        speaker_path = resolve_speaker_path(
            settings,
            payload.voice_id,
        )

        url = (
            f"{settings.xtts_service_url.rstrip('/')}/generate"
        )

        provider_body = {
            "text": payload.text,
            "speaker_wav": str(speaker_path),
            "language": language_code,
        }

        connect_timeout = settings.xtts_connect_timeout
        read_timeout = settings.xtts_read_timeout

        service_name = "XTTS"

    # Call the selected speech service
    try:

        timeout = httpx.Timeout(
            read_timeout,
            connect=connect_timeout,
        )

        async with httpx.AsyncClient(timeout=timeout) as client:

            response = await client.post(
                url,
                json=provider_body,
            )

    except httpx.TimeoutException as exc:

        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail=f"{service_name} speech generation timed out",
        ) from exc

    except httpx.RequestError as exc:

        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"{service_name} speech service is unavailable",
        ) from exc

    if response.status_code >= 400:

        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"{service_name} speech generation failed",
        )

    audio = response.content

    if not audio:

        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"{service_name} returned an empty audio response",
        )

    return audio, emotion


async def _generate_speech(payload: SpeechRequest) -> bytes:
    audio, _ = await _generate_speech_with_emotion(payload)

    return audio


@router.post("/speech/generate")
async def generate_speech(payload: SpeechRequest) -> Response:

    audio, emotion = await _generate_speech_with_emotion(payload)

    # Save successful generation to MySQL history
    try:

        language = route_language(payload)

        voice_name = (
            payload.voice_name
            or payload.voice_id
            or (
                "IndicF5 Telugu Voice"
                if language == "Telugu"
                else "Default AI Voice"
            )
        )

        create_generation_history(
            audio=audio,
            input_text=payload.source_text or payload.text,
            language=language,
            translated_text=(
                payload.text
                if payload.text != (payload.source_text or payload.text)
                else None
            ),
            emotion=emotion,
            voice=voice_name,
        )

    except OSError as exc:

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Generated audio could not be saved to history",
        ) from exc

    except SQLAlchemyError as exc:

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Speech history storage is unavailable",
        ) from exc

    return Response(
        content=audio,
        media_type="audio/wav",
        headers={
            "Content-Disposition": 'inline; filename="voxnova-speech.wav"',
            "Cache-Control": "no-store",
        },
    )
