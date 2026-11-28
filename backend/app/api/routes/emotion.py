import asyncio
import json
from urllib import error, request

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field, field_validator

from app.core.config import get_settings


router = APIRouter(tags=["emotion"])


class EmotionRequest(BaseModel):
    text: str = Field(min_length=1)

    @field_validator("text")
    @classmethod
    def validate_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("text must not be empty")
        settings = get_settings()
        if len(value) > settings.emotion_max_text_length:
            raise ValueError("text exceeds maximum length")
        return value


class EmotionProsody(BaseModel):
    rate: float
    pitch: float
    tone: str
    pauses: str


class EmotionResponse(BaseModel):
    emotion: str
    confidence: float
    category: str
    prosody: EmotionProsody


def _call_emotion_worker(payload: dict) -> dict:
    settings = get_settings()
    worker_url = f"{settings.emotion_worker_url.rstrip('/')}/analyze"
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = request.Request(
        worker_url,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with request.urlopen(
            req,
            timeout=settings.emotion_worker_read_timeout,
        ) as response:
            return json.loads(response.read().decode("utf-8"))
    except error.HTTPError as exc:
        if exc.code in (422,):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Emotion input could not be processed",
            ) from exc
        if exc.code == 404:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Emotion worker route is unavailable",
            ) from exc
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Emotion analysis is temporarily unavailable",
        ) from exc
    except TimeoutError as exc:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Emotion analysis timed out",
        ) from exc
    except (error.URLError, ConnectionError, OSError) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Emotion analysis is temporarily unavailable",
        ) from exc
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Emotion worker returned an invalid response",
        ) from exc


@router.post("/emotion/analyze", response_model=EmotionResponse)
async def analyze_emotion(payload: EmotionRequest) -> EmotionResponse:
    worker_response = await asyncio.to_thread(
        _call_emotion_worker,
        {"text": payload.text},
    )

    try:
        return EmotionResponse(
            emotion=worker_response["emotion"],
            confidence=float(worker_response["confidence"]),
            category=worker_response["category"],
            prosody=worker_response["prosody"],
        )
    except (KeyError, TypeError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Emotion worker returned an invalid response",
        ) from exc
