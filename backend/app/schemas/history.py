from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class HistoryCreate(BaseModel):
    input_text: str = Field(min_length=1)
    language: str = Field(min_length=1, max_length=64)
    translated_text: str | None = None
    emotion: str | None = Field(default=None, max_length=64)
    voice: str = Field(min_length=1, max_length=255)
    audio_path: str | None = Field(default=None, max_length=1024)


class HistoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    input_text: str
    language: str
    translated_text: str | None
    emotion: str | None
    voice: str
    audio_path: str | None
    created_at: datetime
    audio_url: str | None = None
