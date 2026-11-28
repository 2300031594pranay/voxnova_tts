import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.health import router as health_router
from app.api.routes.translate import router as translate_router
from app.api.routes.emotion import router as emotion_router
from app.api.routes.language import router as language_router
from app.api.routes.speech import router as speech_router
from app.api.routes.voices import router as voices_router
from app.api.routes.history import router as history_router
from app.core.config import get_settings
from app.core.database import database_is_configured, get_engine
from app.models.history import Base
from sqlalchemy.exc import SQLAlchemyError

logger = logging.getLogger("voxnova")

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    description="Voice Experience and Language Intelligence Assistant API",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_dev_url,
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix=settings.api_prefix)
app.include_router(translate_router, prefix=settings.api_prefix)
app.include_router(emotion_router, prefix=settings.api_prefix)
app.include_router(language_router, prefix=settings.api_prefix)
app.include_router(speech_router, prefix=settings.api_prefix)
app.include_router(voices_router, prefix=settings.api_prefix)
app.include_router(history_router, prefix=settings.api_prefix)


@app.on_event("startup")
def startup() -> None:
    logger.info("Starting %s in %s mode", settings.app_name, settings.environment)
    if not database_is_configured():
        logger.warning("MySQL is not configured; speech history will be unavailable")
        return
    try:
        Base.metadata.create_all(bind=get_engine())
    except SQLAlchemyError:
        logger.exception("Could not initialize the speech history database")
        raise


@app.on_event("shutdown")
def shutdown() -> None:
    logger.info("Stopping %s", settings.app_name)
