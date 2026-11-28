import asyncio
import json
from urllib import error, request

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field, field_validator

from app.core.config import get_settings


router = APIRouter(tags=["translation"])

SUPPORTED_LANGUAGES = ("English", "Telugu", "Hindi")


class TranslateRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    target_language: str

    @field_validator("text")
    @classmethod
    def validate_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("text must not be empty")
        return value

    @field_validator("target_language")
    @classmethod
    def validate_target_language(cls, value: str) -> str:
        if value not in SUPPORTED_LANGUAGES:
            raise ValueError("target_language must be English, Telugu, or Hindi")
        return value


class TranslateResponse(BaseModel):
    translation: str
    source_language: str
    target_language: str


def _call_translation_worker(payload: dict) -> dict:
    settings = get_settings()
    worker_url = f"{settings.indictrans_worker_url.rstrip('/')}/translate"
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
            timeout=settings.indictrans_worker_read_timeout,
        ) as response:
            return json.loads(response.read().decode("utf-8"))
    except error.HTTPError as exc:
        if exc.code in (400, 422):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Translation input could not be processed",
            ) from exc
        if exc.code == 404:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Translation worker route is unavailable",
            ) from exc
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Translation worker failed",
        ) from exc
    except TimeoutError as exc:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Translation worker timed out",
        ) from exc
    except (error.URLError, ConnectionError, OSError) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Translation worker is unavailable",
        ) from exc
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Translation worker returned an invalid response",
        ) from exc


@router.post("/translate", response_model=TranslateResponse)
async def translate(payload: TranslateRequest) -> TranslateResponse:
    worker_response = await asyncio.to_thread(
        _call_translation_worker,
        {
            "text": payload.text,
            "target_language": payload.target_language,
        },
    )
    translated_text = worker_response.get("translated_text")
    if not isinstance(translated_text, str) or not translated_text.strip():
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Translation worker returned an invalid response",
        )

    return TranslateResponse(
        translation=translated_text,
        source_language=worker_response.get("source_language", ""),
        target_language=payload.target_language,
    )
