from contextlib import asynccontextmanager

import torch
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .config import PORT
from .schemas import TranslateRequest, TranslateResponse
from .translator import IndicTrans2Translator


translator = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global translator
    translator = IndicTrans2Translator()
    yield
    translator = None


app = FastAPI(title="VOXNOVA IndicTrans2 Translation Service", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8080",
        "http://127.0.0.1:8080",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    processor_available = translator is not None and translator.processor is not None
    return {
        "status": "ok",
        "gpu_available": torch.cuda.is_available(),
        "processor_available": processor_available,
        "model_loaded": (
            translator.loaded_direction if translator and translator.models else None
        ),
        "device": str(translator.device) if translator else None,
    }


@app.post("/translate", response_model=TranslateResponse)
def translate(request: TranslateRequest):
    try:
        source_language = translator.detect_language(request.text)
        translated_text, model_used, processing_time = translator.translate(
            request.text, source_language, request.target_language
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Translation failed: {exc}") from exc

    return TranslateResponse(
        original_text=request.text,
        translated_text=translated_text,
        source_language=source_language,
        target_language=request.target_language,
        model_used=model_used,
        processing_time=round(processing_time, 6),
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("translation_service.main:app", host="127.0.0.1", port=PORT)
