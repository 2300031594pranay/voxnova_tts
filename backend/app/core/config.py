from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "VOXNOVA"
    api_prefix: str = "/api"
    frontend_dev_url: str = "http://localhost:3000"
    xtts_service_url: str = "http://127.0.0.1:8003"
    xtts_speaker_wav: str = "models/my_voice.wav"
    xtts_connect_timeout: float = 5.0
    xtts_read_timeout: float = 600.0
    indicf5_service_url: str = "http://127.0.0.1:8004"
    indicf5_connect_timeout: float = 5.0
    indicf5_read_timeout: float = 1800.0
    speech_max_text_length: int = 5000
    environment: str = "development"
    indictrans_worker_url: str = "http://127.0.0.1:8001"
    indictrans_worker_connect_timeout: float = 5.0
    indictrans_worker_read_timeout: float = 180.0
    emotion_worker_url: str = "http://127.0.0.1:8002"
    emotion_worker_connect_timeout: float = 5.0
    emotion_worker_read_timeout: float = 60.0
    emotion_max_text_length: int = 4000
    mysql_host: str = "localhost"
    mysql_port: int = 3306
    mysql_database: str = "voxnova_db"
    mysql_user: str | None = None
    mysql_password: str | None = None

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
