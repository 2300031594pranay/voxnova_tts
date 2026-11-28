from pydantic import BaseModel, Field, field_validator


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
    original_text: str
    translated_text: str
    source_language: str
    target_language: str
    model_used: str
    processing_time: float

