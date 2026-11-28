from pathlib import Path
import os
import re
import tempfile
import threading

import numpy as np
import soundfile as sf

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from starlette.background import BackgroundTask
from transformers import AutoModel


app = FastAPI(title="VOXNOVA IndicF5 Service")

BACKEND_ROOT = Path(__file__).resolve().parent

REFERENCE_AUDIO = (
    BACKEND_ROOT / "app" / "assets" / "voices" / "telugu_reference.wav"
)

REFERENCE_TEXT = (
    "నమస్కారం, నా పేరు ప్రణయ్. నేను తెలుగులో మాట్లాడుతున్నాను. "
    "మన తెలుగు భాష చాలా అందమైనది."
)

SAMPLE_RATE = 24000
MAX_CHUNK_LENGTH = 200

print("Loading IndicF5 model...", flush=True)

model = AutoModel.from_pretrained(
    "ai4bharat/IndicF5",
    trust_remote_code=True
)

print("IndicF5 loaded successfully!", flush=True)

generation_lock = threading.Lock()


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=5000)


@app.get("/health")
def health():
    return {"status": "ready", "model": "IndicF5"}


def split_text(text: str):
    text = re.sub(r"\s+", " ", text.strip())
    sentences = re.split(r"(?<=[.!?।])\s+", text)

    chunks = []

    for sentence in sentences:
        words = sentence.split()
        current = ""

        for word in words:
            candidate = f"{current} {word}".strip()

            if len(candidate) <= MAX_CHUNK_LENGTH:
                current = candidate
            else:
                if current:
                    chunks.append(current)

                while len(word) > MAX_CHUNK_LENGTH:
                    chunks.append(word[:MAX_CHUNK_LENGTH])
                    word = word[MAX_CHUNK_LENGTH:]

                current = word

        if current:
            chunks.append(current)

    return chunks


def convert_audio(audio):
    if hasattr(audio, "detach"):
        audio = audio.detach().cpu().numpy()

    audio = np.asarray(audio)

    if np.issubdtype(audio.dtype, np.integer):
        audio = audio.astype(np.float32) / 32768.0
    else:
        audio = audio.astype(np.float32)

    audio = np.squeeze(audio)

    if audio.ndim != 1:
        raise ValueError("Unexpected audio shape returned by IndicF5")

    if audio.size == 0:
        raise ValueError("IndicF5 returned empty audio")

    return audio


@app.post("/generate")
def generate_speech(payload: SpeechRequest):
    if not payload.text.strip():
        raise HTTPException(
            status_code=400,
            detail="Text cannot be empty"
        )

    if not REFERENCE_AUDIO.is_file():
        raise HTTPException(
            status_code=500,
            detail="Telugu reference audio file not found"
        )

    chunks = split_text(payload.text)

    if not chunks:
        raise HTTPException(
            status_code=400,
            detail="No valid text to generate"
        )

    output_path = None

    try:
        print(
            f"Generating {len(chunks)} Telugu audio chunks...",
            flush=True
        )

        audio_parts = []

        with generation_lock:
            for index, chunk in enumerate(chunks, start=1):
                print(
                    f"Generating chunk {index}/{len(chunks)}...",
                    flush=True
                )

                audio = model(
                    chunk,
                    ref_audio_path=str(REFERENCE_AUDIO),
                    ref_text=REFERENCE_TEXT
                )

                audio_parts.append(convert_audio(audio))

        silence = np.zeros(
            int(SAMPLE_RATE * 0.05),
            dtype=np.float32
        )

        combined_audio = []

        for index, part in enumerate(audio_parts):
            if index > 0:
                combined_audio.append(silence)

            combined_audio.append(part)

        final_audio = np.concatenate(combined_audio)

        fd, output_path = tempfile.mkstemp(suffix=".wav")
        os.close(fd)

        sf.write(
            output_path,
            final_audio,
            SAMPLE_RATE
        )

        print("Telugu audio generation completed!", flush=True)

        return FileResponse(
            output_path,
            media_type="audio/wav",
            filename="voxnova_telugu.wav",
            background=BackgroundTask(
                lambda: os.remove(output_path)
                if output_path and os.path.exists(output_path)
                else None
            )
        )

    except Exception as exc:
        if output_path and os.path.exists(output_path):
            os.remove(output_path)

        print(f"IndicF5 error: {exc}", flush=True)

        raise HTTPException(
            status_code=500,
            detail="IndicF5 speech generation failed"
        ) from exc

