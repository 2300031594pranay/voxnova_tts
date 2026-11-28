import logging

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.history import SpeechHistory
from app.schemas.history import HistoryCreate, HistoryRead
from app.services.history import history_response, remove_generated_audio, resolve_audio_path

logger = logging.getLogger("voxnova.history")
router = APIRouter(tags=["history"], prefix="/history")


@router.post("", response_model=HistoryRead, status_code=status.HTTP_201_CREATED)
def create_history(payload: HistoryCreate, db: Session = Depends(get_db)) -> HistoryRead:
    record = SpeechHistory(**payload.model_dump())
    try:
        db.add(record)
        db.commit()
        db.refresh(record)
    except SQLAlchemyError as exc:
        db.rollback()
        logger.exception("Could not create speech history record")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Speech history storage is unavailable",
        ) from exc
    return history_response(record)


@router.get("", response_model=list[HistoryRead])
def list_history(db: Session = Depends(get_db)) -> list[HistoryRead]:
    try:
        records = db.scalars(
            select(SpeechHistory).order_by(SpeechHistory.created_at.desc(), SpeechHistory.id.desc())
        ).all()
    except SQLAlchemyError as exc:
        logger.exception("Could not retrieve speech history")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Speech history storage is unavailable",
        ) from exc
    return [history_response(record) for record in records]


@router.get("/{history_id}/audio")
def play_history_audio(history_id: int, db: Session = Depends(get_db)) -> FileResponse:
    record = db.get(SpeechHistory, history_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Speech history record not found")
    audio_file = resolve_audio_path(record.audio_path)
    if audio_file is None or not audio_file.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Audio file is unavailable")
    return FileResponse(audio_file, media_type="audio/wav")


@router.get("/{history_id}", response_model=HistoryRead)
def get_history(history_id: int, db: Session = Depends(get_db)) -> HistoryRead:
    record = db.get(SpeechHistory, history_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Speech history record not found")
    return history_response(record)


@router.delete("/{history_id}")
def delete_history(history_id: int, db: Session = Depends(get_db)) -> dict:
    record = db.get(SpeechHistory, history_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Speech history record not found")
    audio_path = record.audio_path
    try:
        db.delete(record)
        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        logger.exception("Could not delete speech history record %s", history_id)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Speech history storage is unavailable",
        ) from exc
    remove_generated_audio(audio_path)
    return {"deleted": True, "id": history_id}


@router.delete("")
def clear_history(db: Session = Depends(get_db)) -> dict:
    try:
        records = db.scalars(select(SpeechHistory)).all()
        deleted_count = len(records)
        audio_paths = [record.audio_path for record in records]
        for record in records:
            db.delete(record)
        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        logger.exception("Could not clear speech history")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Speech history storage is unavailable",
        ) from exc
    for audio_path in audio_paths:
        remove_generated_audio(audio_path)
    return {"deleted": True, "count": deleted_count}


