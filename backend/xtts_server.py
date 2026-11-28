
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from starlette.background import BackgroundTask
from pydantic import BaseModel
from TTS.api import TTS
import tempfile
import os
import threading
import numpy as np
import soundfile as sf
import re
import traceback

app = FastAPI(title="VOXNOVA XTTS Service")

BACKEND_ROOT = Path(__file__).resolve().parent
VOICE_ROOT = (BACKEND_ROOT / "models").resolve()

print("Loading XTTS-v2 model...", flush=True)

tts = TTS(
    "tts_models/multilingual/multi-dataset/xtts_v2",
    gpu=False
)

print("XTTS-v2 loaded successfully!", flush=True)

generation_lock = threading.Lock()


class SpeechRequest(BaseModel):
    text: str
    speaker_wav: str = "models/my_voice.wav"
    language: str = "en"


def split_text(text, max_chars=220):
    sentences = re.split(r'(?<=[.!?;])\s+', text.strip())

    chunks = []
    current = ""

    for sentence in sentences:
        words = sentence.split()

        for word in words:
            if len(word) > max_chars:
                raise ValueError("A single word exceeds the text limit")

            candidate = f"{current} {word}".strip()

            if len(candidate) <= max_chars:
                current = candidate
            else:
                if current:
                    chunks.append(current)
                current = word

        if current and sentence.endswith((".", "!", "?", ";")):
            chunks.append(current)
            current = ""

    if current:
        chunks.append(current)

    return chunks


@app.get("/health")
def health():
    return {"status": "ready", "model": "XTTS-v2"}


@app.post("/generate")
def generate_speech(payload: SpeechRequest):

    if not payload.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty")

    if len(payload.text) > 5000:
        raise HTTPException(status_code=400, detail="Text cannot exceed 5000 characters")

    voice_path = Path(payload.speaker_wav).expanduser()

    if not voice_path.is_absolute():
        voice_path = BACKEND_ROOT / voice_path

    voice_path = voice_path.resolve()

    if not voice_path.is_file():
        raise HTTPException(status_code=400, detail="Reference voice file not found")

    if VOICE_ROOT not in voice_path.parents:
        raise HTTPException(status_code=400, detail="Reference voice is outside approved directory")

    if payload.language not in ["en", "hi"]:
        raise HTTPException(status_code=400, detail="Supported languages: en, hi")

    output_path = None
    chunk_files = []

    try:
        chunks = split_text(payload.text)

        print(f"Generating {len(chunks)} XTTS chunks...", flush=True)

        with generation_lock:

            audio_parts = []
            sample_rate = None

            for index, chunk in enumerate(chunks, start=1):

                print(f"Generating chunk {index}/{len(chunks)}", flush=True)

                temp = tempfile.NamedTemporaryFile(suffix=".wav", delete=False)
                chunk_path = temp.name
                temp.close()
                chunk_files.append(chunk_path)

                tts.tts_to_file(
                    text=chunk,
                    speaker_wav=str(voice_path),
                    language=payload.language,
                    file_path=chunk_path
                )

                audio, sr = sf.read(chunk_path, dtype="float32")

                if audio.size == 0:
                    raise RuntimeError(f"XTTS generated empty audio for chunk {index}")

                if sample_rate is None:
                    sample_rate = sr
                elif sample_rate != sr:
                    raise RuntimeError("Audio sample rates do not match")

                audio_parts.append(audio)

                # Add a short pause between chunks.
                if index < len(chunks):
                    audio_parts.append(
                        np.zeros(int(sample_rate * 0.15), dtype=np.float32)
                    )

            combined_audio = np.concatenate(audio_parts)

        output = tempfile.NamedTemporaryFile(suffix=".wav", delete=False)
        output_path = output.name
        output.close()

        sf.write(output_path, combined_audio, sample_rate)

        return FileResponse(
            output_path,
            media_type="audio/wav",
            filename="voxnova_speech.wav",
            background=BackgroundTask(
                lambda: os.remove(output_path)
                if os.path.exists(output_path) else None
            )
        )

    except Exception as exc:

        print("XTTS GENERATION ERROR:", flush=True)
        traceback.print_exc()

        if output_path and os.path.exists(output_path):
            os.remove(output_path)

        raise HTTPException(
            status_code=500,
            detail=str(exc)
        )

    finally:
        for file_path in chunk_files:
            if os.path.exists(file_path):
                os.remove(file_path)
