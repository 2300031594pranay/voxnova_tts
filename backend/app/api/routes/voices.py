import json
import shutil
import subprocess
import uuid
import wave
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse

from app.core.config import get_settings


router = APIRouter(tags=["voices"])
BACKEND_ROOT = Path(__file__).resolve().parents[3]
VOICES_ROOT = (BACKEND_ROOT / "models" / "voices").resolve()
CUSTOM_ROOT = (VOICES_ROOT / "custom").resolve()
REGISTRY_PATH = (VOICES_ROOT / "registry.json").resolve()
MAX_UPLOAD_BYTES = 10 * 1024 * 1024
MIN_DURATION_SECONDS = 1.0
MAX_DURATION_SECONDS = 30.0


def _ensure_storage() -> None:
    CUSTOM_ROOT.mkdir(parents=True, exist_ok=True)
    if not REGISTRY_PATH.exists():
        REGISTRY_PATH.write_text("[]", encoding="utf-8")


def _load_registry() -> list[dict]:
    _ensure_storage()
    try:
        data = json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except (json.JSONDecodeError, OSError) as exc:
        raise HTTPException(status_code=500, detail="Voice registry could not be read") from exc


def _save_registry(records: list[dict]) -> None:
    temporary = REGISTRY_PATH.with_suffix(".tmp")
    temporary.write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")
    temporary.replace(REGISTRY_PATH)


def _validate_wav(path: Path) -> float:
    try:
        with wave.open(str(path), "rb") as wav_file:
            frames = wav_file.getnframes()
            rate = wav_file.getframerate()
            channels = wav_file.getnchannels()
            if rate <= 0 or channels <= 0 or frames <= 0:
                raise ValueError("Audio contains no valid data")
            duration = frames / float(rate)
    except (wave.Error, EOFError, ValueError, OSError) as exc:
        raise HTTPException(status_code=400, detail="Upload must contain valid WAV audio data") from exc
    if duration < MIN_DURATION_SECONDS:
        raise HTTPException(status_code=400, detail="Voice sample must be at least 1 second long")
    if duration > MAX_DURATION_SECONDS:
        raise HTTPException(status_code=400, detail="Voice sample must not exceed 30 seconds")
    return duration


def resolve_voice_path(voice_id: str | None) -> Path:
    settings = get_settings()
    if not voice_id or voice_id == "default":
        configured = Path(settings.xtts_speaker_wav).expanduser()
        resolved = configured if configured.is_absolute() else BACKEND_ROOT / configured
        resolved = resolved.resolve()
        approved_root = (BACKEND_ROOT / "models").resolve()
        if approved_root not in resolved.parents or not resolved.is_file():
            raise HTTPException(status_code=503, detail="Default reference voice is unavailable")
        return resolved

    for record in _load_registry():
        if record.get("voice_id") != voice_id:
            continue
        if record.get("voice_type") != "custom":
            raise HTTPException(status_code=400, detail="Invalid custom voice selection")
        stored_path = record.get("file_path")
        if not isinstance(stored_path, str):
            break
        resolved = (BACKEND_ROOT / stored_path).resolve()
        if CUSTOM_ROOT not in resolved.parents or not resolved.is_file():
            break
        return resolved
    return resolve_voice_path("default")


def _new_voice_record(name: str, voice_path: Path, duration: float) -> dict:
    voice_id = f"voice-{uuid.uuid4().hex}"
    relative_path = voice_path.resolve().relative_to(BACKEND_ROOT).as_posix()
    return {
        "voice_id": voice_id,
        "name": name.strip() or "My voice",
        "file_path": relative_path,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "voice_type": "custom",
        "duration_seconds": round(duration, 2),
    }


def _save_upload(upload: UploadFile, name: str, convert: bool = False) -> dict:
    _ensure_storage()
    if upload.content_type and upload.content_type not in {
        "audio/wav",
        "audio/x-wav",
        "audio/wave",
        "application/octet-stream",
    } and upload.filename and upload.filename.lower().endswith(".wav"):
        raise HTTPException(status_code=415, detail="Unsupported audio file type")

    suffix = Path(upload.filename or "voice").suffix.lower()
    if not suffix == ".wav" and not convert:
        raise HTTPException(status_code=415, detail="Only WAV voice samples are supported")

    contents = upload.file.read(MAX_UPLOAD_BYTES + 1)
    if len(contents) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Voice sample must be 10 MB or smaller")
    if not contents:
        raise HTTPException(status_code=400, detail="Voice file is empty")

    voice_id = f"voice-{uuid.uuid4().hex}"
    source = CUSTOM_ROOT / f"{voice_id}-source{suffix or '.audio'}"
    destination = CUSTOM_ROOT / f"{voice_id}.wav"
    source.write_bytes(contents)
    try:
        if suffix == ".wav":
            shutil.copyfile(source, destination)
        else:
            ffmpeg = shutil.which("ffmpeg")
            if not ffmpeg:
                raise HTTPException(status_code=422, detail="This recording format requires FFmpeg, which is unavailable")
            result = subprocess.run(
                [ffmpeg, "-v", "error", "-i", str(source), "-ar", "24000", "-ac", "1", "-y", str(destination)],
                capture_output=True,
                timeout=30,
                check=False,
            )
            if result.returncode != 0:
                raise HTTPException(status_code=400, detail="Recording could not be converted to WAV")
        try:
            duration = _validate_wav(destination)
        except HTTPException:
            destination.unlink(missing_ok=True)
            raise
    finally:
        source.unlink(missing_ok=True)

    record = _new_voice_record(name, destination, duration)
    record["voice_id"] = voice_id
    records = _load_registry()
    records.append(record)
    _save_registry(records)
    return record


@router.get("/voices")
async def list_voices() -> list[dict]:
    settings = get_settings()
    default_path = resolve_voice_path("default")
    built_in = [{
        "voice_id": "default",
        "name": "Default AI Voice",
        "voice_type": "built_in",
        "created_at": None,
        "preview_url": "/api/voices/default/preview",
    }] if default_path.is_file() else []
    return built_in + _load_registry()


@router.post("/voices/upload", status_code=status.HTTP_201_CREATED)
async def upload_voice(file: UploadFile = File(...), name: str = Form("My voice")) -> dict:
    return _save_upload(file, name)


@router.post("/voices/record", status_code=status.HTTP_201_CREATED)
async def record_voice(file: UploadFile = File(...), name: str = Form("Recorded voice")) -> dict:
    return _save_upload(file, name, convert=True)


@router.delete("/voices/{voice_id}")
async def delete_voice(voice_id: str) -> dict:
    if voice_id == "default":
        raise HTTPException(status_code=403, detail="Built-in voices cannot be deleted")
    records = _load_registry()
    record = next((item for item in records if item.get("voice_id") == voice_id), None)
    if record is None:
        raise HTTPException(status_code=404, detail="Custom voice not found")
    stored_path = (BACKEND_ROOT / record["file_path"]).resolve()
    if CUSTOM_ROOT not in stored_path.parents or stored_path.suffix.lower() != ".wav":
        raise HTTPException(status_code=400, detail="Invalid custom voice record")
    stored_path.unlink(missing_ok=True)
    _save_registry([item for item in records if item.get("voice_id") != voice_id])
    return {"deleted": True, "voice_id": voice_id}


@router.get("/voices/{voice_id}/preview")
async def preview_voice(voice_id: str) -> FileResponse:
    path = resolve_voice_path(voice_id)
    return FileResponse(path, media_type="audio/wav", filename=f"{voice_id}.wav")
