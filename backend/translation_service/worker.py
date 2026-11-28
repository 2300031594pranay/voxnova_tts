import json
import logging
import signal
import sys
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

from .config import HOST, PORT
from .translator import IndicTrans2Translator


logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
LOGGER = logging.getLogger("voxnova.translation_worker")
SUPPORTED_LANGUAGES = ("English", "Telugu", "Hindi")


class TranslationWorker:
    def __init__(self) -> None:
        self.translator = IndicTrans2Translator()

    def shutdown(self) -> None:
        self.translator.release()


WORKER = TranslationWorker()


class WorkerRequestHandler(BaseHTTPRequestHandler):
    server_version = "VOXNOVATranslationWorker/1.0"

    def log_message(self, format: str, *args) -> None:
        LOGGER.info("%s - %s", self.address_string(), format % args)

    def _send_json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        if urlsplit(self.path).path != "/health":
            self._send_json(HTTPStatus.NOT_FOUND, {"detail": "Not found"})
            return

        self._send_json(
            HTTPStatus.OK,
            {
                "status": "ok",
                "gpu_available": WORKER.translator.gpu_available,
                "processor_available": WORKER.translator.processor is not None,
                "model_loaded": WORKER.translator.loaded_direction,
                "device": str(WORKER.translator.device),
            },
        )

    def do_POST(self) -> None:
        if urlsplit(self.path).path != "/translate":
            self._send_json(HTTPStatus.NOT_FOUND, {"detail": "Not found"})
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0:
                raise ValueError("Request body is required")
            if length > 1024 * 1024:
                raise ValueError("Request body is too large")
            request = json.loads(self.rfile.read(length).decode("utf-8"))
            if not isinstance(request, dict):
                raise ValueError("Request body must be a JSON object")
        except (json.JSONDecodeError, UnicodeDecodeError, ValueError) as exc:
            self._send_json(HTTPStatus.BAD_REQUEST, {"detail": str(exc)})
            return

        text = request.get("text")
        target_language = request.get("target_language")
        if not isinstance(text, str) or not text.strip():
            self._send_json(HTTPStatus.BAD_REQUEST, {"detail": "text must not be empty"})
            return
        if not isinstance(target_language, str) or target_language not in SUPPORTED_LANGUAGES:
            self._send_json(
                HTTPStatus.BAD_REQUEST,
                {"detail": "target_language must be English, Telugu, or Hindi"},
            )
            return

        try:
            source_language = WORKER.translator.detect_language(text.strip())
            translated_text, model_used, processing_time = WORKER.translator.translate(
                text.strip(), source_language, target_language
            )
        except ValueError as exc:
            self._send_json(HTTPStatus.BAD_REQUEST, {"detail": str(exc)})
            return
        except Exception:
            LOGGER.exception("Translation failed")
            self._send_json(
                HTTPStatus.INTERNAL_SERVER_ERROR,
                {"detail": "Translation failed"},
            )
            return

        self._send_json(
            HTTPStatus.OK,
            {
                "original_text": text.strip(),
                "translated_text": translated_text,
                "source_language": source_language,
                "target_language": target_language,
                "model_used": model_used,
                "processing_time": round(processing_time, 6),
            },
        )


class LocalhostHTTPServer(ThreadingHTTPServer):
    daemon_threads = True


def _stop_on_signal(signum, frame) -> None:
    raise KeyboardInterrupt


def main() -> int:
    server = LocalhostHTTPServer((HOST, PORT), WorkerRequestHandler)
    server.daemon_threads = True

    signal.signal(signal.SIGINT, _stop_on_signal)
    if hasattr(signal, "SIGTERM"):
        signal.signal(signal.SIGTERM, _stop_on_signal)

    LOGGER.info("Translation worker listening on http://%s:%s", HOST, PORT)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        LOGGER.info("Translation worker shutting down")
    finally:
        server.server_close()
        WORKER.shutdown()
    return 0


if __name__ == "__main__":
    sys.exit(main())
