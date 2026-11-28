import gc
import json
import signal
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse


BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from emotion_service.classifier import (  # noqa: E402
    EmotionClassifier,
    LABEL_TO_VOXNOVA,
    VOXNOVA_EMOTIONS,
)


HOST = "127.0.0.1"
PORT = 8002
MAX_TEXT_LENGTH = 4000

classifier = EmotionClassifier()
classifier_lock = threading.Lock()


EMOTION_CATEGORIES = {
    "Happy": "positive",
    "Sad": "negative",
    "Angry": "negative",
    "Fear": "negative",
    "Excited": "positive",
    "Neutral": "neutral",
}

PROSODY = {
    "Happy": {"rate": 1.05, "pitch": 1.02, "tone": "warm", "pauses": "natural"},
    "Sad": {"rate": 0.85, "pitch": 0.92, "tone": "soft", "pauses": "extended"},
    "Angry": {"rate": 1.08, "pitch": 1.08, "tone": "firm", "pauses": "short"},
    "Fear": {"rate": 1.00, "pitch": 1.12, "tone": "tense", "pauses": "short"},
    "Excited": {"rate": 1.12, "pitch": 1.12, "tone": "bright", "pauses": "short"},
    "Neutral": {"rate": 1.00, "pitch": 1.00, "tone": "neutral", "pauses": "natural"},
}


def mapped_threshold_prediction(result: dict) -> tuple[str, float]:
    candidates: dict[str, float] = {}
    for label in result["labels_above_threshold"]:
        emotion = LABEL_TO_VOXNOVA.get(label.lower())
        if emotion in VOXNOVA_EMOTIONS and emotion != "Calm":
            probability = float(result["raw_label_probabilities"][label])
            candidates[emotion] = max(candidates.get(emotion, 0.0), probability)

    if not candidates:
        return "Neutral", 0.0

    emotion = max(sorted(candidates), key=lambda name: candidates[name])
    return emotion, candidates[emotion]


def ensure_classifier_loaded() -> None:
    if classifier.model is not None and classifier.tokenizer is not None:
        return
    classifier.load()


class EmotionWorkerHandler(BaseHTTPRequestHandler):
    server_version = "VOXNOVAEmotionWorker/1.0"

    def log_message(self, format: str, *args) -> None:
        return

    def send_json(self, status_code: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        if urlparse(self.path).path != "/health":
            self.send_json(404, {"error": "not_found"})
            return
        self.send_json(
            200,
            {
                "status": "ok",
                "model_loaded": classifier.model is not None and classifier.tokenizer is not None,
            },
        )

    def do_POST(self) -> None:
        if urlparse(self.path).path != "/analyze":
            self.send_json(404, {"error": "not_found"})
            return

        try:
            content_length = int(self.headers.get("Content-Length", "0"))
            if content_length <= 0 or content_length > MAX_TEXT_LENGTH + 1024:
                self.send_json(400, {"error": "invalid_request"})
                return
            payload = json.loads(self.rfile.read(content_length).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError, ValueError):
            self.send_json(400, {"error": "invalid_request"})
            return

        text = payload.get("text")
        if not isinstance(text, str) or not text.strip():
            self.send_json(422, {"error": "text must not be empty"})
            return
        text = text.strip()
        if len(text) > MAX_TEXT_LENGTH:
            self.send_json(422, {"error": "text exceeds maximum length"})
            return

        try:
            with classifier_lock:
                ensure_classifier_loaded()
                result = classifier.classify(text)
            emotion, confidence = mapped_threshold_prediction(result)
            self.send_json(
                200,
                {
                    "emotion": emotion,
                    "confidence": confidence,
                    "category": EMOTION_CATEGORIES[emotion],
                    "prosody": PROSODY[emotion],
                    "raw_label_probabilities": result["raw_label_probabilities"],
                },
            )
        except Exception:
            self.send_json(503, {"error": "classifier_unavailable"})


def shutdown_worker(_signum=None, _frame=None) -> None:
    classifier.unload()
    gc.collect()
    raise SystemExit(0)


def main() -> int:
    signal.signal(signal.SIGINT, shutdown_worker)
    signal.signal(signal.SIGTERM, shutdown_worker)
    server = ThreadingHTTPServer((HOST, PORT), EmotionWorkerHandler)
    server.serve_forever(poll_interval=0.5)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
