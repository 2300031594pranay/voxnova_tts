import gc
import time
import threading

import torch
from IndicTransToolkit import IndicProcessor
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

from .config import MODEL_PATHS


LANGUAGE_CODES = {
    "English": "eng_Latn",
    "Telugu": "tel_Telu",
    "Hindi": "hin_Deva",
}


class IndicTrans2Translator:
    def __init__(self) -> None:
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.processor = self._load_processor()
        self.models = {}
        self.loaded_model_paths = {}
        self.loaded_direction = None
        self.translation_lock = threading.Lock()

    def _load_processor(self):
        return IndicProcessor(inference=True)

    def _load_model(self, direction: str):
        path = MODEL_PATHS[direction]
        required = ("config.json", "tokenizer_config.json", "model.safetensors")
        missing = [name for name in required if not (path / name).is_file()]
        if missing:
            raise FileNotFoundError(f"{path}: missing {', '.join(missing)}")

        tokenizer = AutoTokenizer.from_pretrained(
            str(path), trust_remote_code=True, local_files_only=True
        )
        model = AutoModelForSeq2SeqLM.from_pretrained(
            str(path), trust_remote_code=True, local_files_only=True
        )
        model.to(self.device)
        if self.device.type == "cuda":
            model.half()
        model.eval()
        return tokenizer, model

    def _release_current_model(self) -> None:
        if self.loaded_direction is None:
            return
        self.models.pop(self.loaded_direction, None)
        self.loaded_model_paths.pop(self.loaded_direction, None)
        self.loaded_direction = None
        gc.collect()
        if torch.cuda.is_available():
            torch.cuda.empty_cache()

    def _ensure_model_loaded(self, direction: str) -> None:
        if self.loaded_direction == direction:
            return
        self._release_current_model()
        tokenizer, model = self._load_model(direction)
        self.models[direction] = (tokenizer, model)
        self.loaded_model_paths[direction] = str(MODEL_PATHS[direction])
        self.loaded_direction = direction
        gc.collect()

    def detect_language(self, text: str) -> str:
        telugu_letters = sum(0x0C00 <= ord(char) <= 0x0C7F for char in text)
        hindi_letters = sum(0x0900 <= ord(char) <= 0x097F for char in text)
        ascii_letters = sum(char.isascii() and char.isalpha() for char in text)

        counts = {
            "English": ascii_letters,
            "Telugu": telugu_letters,
            "Hindi": hindi_letters,
        }
        detected = max(counts, key=counts.get)
        if counts[detected] == 0:
            raise ValueError(
                "Could not detect source language from English, Telugu, or Hindi text"
            )
        top_count = sorted(counts.values(), reverse=True)
        if len(top_count) > 1 and top_count[0] == top_count[1] != 0:
            raise ValueError("Source language is ambiguous")
        return detected

    def translate(self, text: str, source_language: str, target_language: str):
        if source_language == target_language:
            return text, "identity (no model)", 0.0

        direction = self._direction(source_language, target_language)
        with self.translation_lock:
            self._ensure_model_loaded(direction)
            tokenizer, model = self.models[direction]
            started = time.perf_counter()

            prepared = self.processor.preprocess_batch(
                [text],
                src_lang=LANGUAGE_CODES[source_language],
                tgt_lang=LANGUAGE_CODES[target_language],
            )
            inputs = tokenizer(
                prepared,
                return_tensors="pt",
                padding=True,
                truncation=True,
                max_length=256,
                return_attention_mask=True,
            ).to(self.device)

            with torch.inference_mode():
                generated = model.generate(
                    **inputs,
                    use_cache=False,
                    min_length=0,
                    max_length=256,
                    num_beams=5,
                    num_return_sequences=1,
                )

            decoded = tokenizer.batch_decode(
                generated,
                skip_special_tokens=True,
                clean_up_tokenization_spaces=True,
            )
            translated = self.processor.postprocess_batch(
                decoded, lang=LANGUAGE_CODES[target_language]
            )[0]
        return translated, self.loaded_model_paths[direction], time.perf_counter() - started

    @staticmethod
    def _direction(source_language: str, target_language: str) -> str:
        if source_language == "English":
            return "en-indic"
        if target_language == "English":
            return "indic-en"
        return "indic-indic"

    @property
    def gpu_available(self) -> bool:
        return self.device.type == "cuda"

    def release(self) -> None:
        """Release the resident model, including during worker shutdown."""
        with self.translation_lock:
            self._release_current_model()
