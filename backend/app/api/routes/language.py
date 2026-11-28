import asyncio
import threading
import time
from collections import Counter

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, field_validator

router = APIRouter(tags=["language"])
MAX_TEXT_LENGTH = 4000
_lock = threading.Lock()
_loaded = True


class LanguageDetectionRequest(BaseModel):
    text: str = Field(min_length=1)

    @field_validator("text")
    @classmethod
    def validate_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("text must not be empty")
        if len(value) > MAX_TEXT_LENGTH:
            raise ValueError("text exceeds maximum length")
        return value


class LanguageDetectionResponse(BaseModel):
    language: str
    confidence: float = Field(ge=0.0, le=1.0)


DEVANAGARI = range(0x0900, 0x0980)
TELUGU = range(0x0C00, 0x0C80)
LATIN_ASCII = range(ord("A"), ord("z") + 1)


def script_name(character: str) -> str | None:
    codepoint = ord(character)
    if codepoint in DEVANAGARI:
        return "Hindi"
    if codepoint in TELUGU:
        return "Telugu"
    if character.isascii() and character.isalpha():
        return "English"
    return None


def detect_language(text: str) -> dict:
    started = time.perf_counter()
    with _lock:
        if not _loaded:
            raise RuntimeError("language detector unavailable")

        counts = Counter()
        supported_letters = 0
        for character in text:
            language = script_name(character)
            if language is not None:
                counts[language] += 1
                supported_letters += 1

        alphabetic_chars = sum(character.isalpha() for character in text)
        if supported_letters == 0 or alphabetic_chars == 0:
            language = "Unsupported"
            confidence = 0.0
        elif len(counts) > 1:
            dominant_language, dominant_count = counts.most_common(1)[0]
            share = dominant_count / supported_letters
            if share >= 0.7:
                language = dominant_language
                confidence = round(0.5 + (0.45 * share), 3)
            else:
                language = "Uncertain"
                confidence = round(share, 3)
        else:
            language, dominant_count = counts.most_common(1)[0]
            script_ratio = supported_letters / max(alphabetic_chars, 1)
            confidence = round(min(0.95, 0.55 + (0.40 * script_ratio)), 3)
            if dominant_count < 2:
                confidence = min(confidence, 0.60)

        return {
            "language": language,
            "confidence": confidence,
            "inference_seconds": round(time.perf_counter() - started, 6),
        }


@router.post("/language/detect", response_model=LanguageDetectionResponse)
async def detect(payload: LanguageDetectionRequest) -> LanguageDetectionResponse:
    try:
        result = await asyncio.to_thread(detect_language, payload.text)
        return LanguageDetectionResponse(
            language=result["language"],
            confidence=float(result["confidence"]),
        )
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Language detector is temporarily unavailable",
        ) from exc
