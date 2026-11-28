import os
from pathlib import Path


MODEL_DIR = Path(
    os.getenv("VOXNOVA_INDICTRANS_MODEL_DIR", "/home/pranay_balaji/models/indictrans2")
)
PROCESSOR_SOURCE = Path(
    os.getenv(
        "VOXNOVA_INDICTRANS_PROCESSOR_SOURCE",
        str(Path(__file__).resolve().parent / "processor_source"),
    )
)
HOST = os.getenv("VOXNOVA_TRANSLATION_HOST", "127.0.0.1")
PORT = int(os.getenv("VOXNOVA_TRANSLATION_PORT", "8001"))

MODEL_PATHS = {
    "en-indic": MODEL_DIR / "indictrans2-en-indic-dist-200M",
    "indic-en": MODEL_DIR / "indictrans2-indic-en-dist-200M",
    "indic-indic": MODEL_DIR / "indictrans2-indic-indic-dist-320M",
}
