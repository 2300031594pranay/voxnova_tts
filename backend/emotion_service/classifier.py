import gc
import importlib.util
import json
import time
from pathlib import Path
from typing import Any

import torch
from transformers import AutoConfig, AutoModelForSequenceClassification, AutoTokenizer
from huggingface_hub import hf_hub_download


MODEL_ID = "Horizon-Labs/multilingual-emotions-base"

VOXNOVA_EMOTIONS = (
    "Happy",
    "Sad",
    "Angry",
    "Fear",
    "Excited",
    "Calm",
    "Neutral",
)

# A positive label is mapped only to categories supported by the model card/config.
# Calm has no defensible source label and must remain unmapped.
LABEL_TO_VOXNOVA = {
    "admiration": None,
    "amusement": "Happy",
    "anger": "Angry",
    "annoyance": "Angry",
    "approval": None,
    "caring": None,
    "confusion": None,
    "curiosity": None,
    "desire": None,
    "disappointment": "Sad",
    "disapproval": "Angry",
    "disgust": None,
    "embarrassment": None,
    "excitement": "Excited",
    "fear": "Fear",
    "gratitude": None,
    "grief": "Sad",
    "joy": "Happy",
    "love": None,
    "nervousness": "Fear",
    "optimism": "Happy",
    "pride": None,
    "realization": None,
    "relief": "Happy",
    "remorse": "Sad",
    "sadness": "Sad",
    "surprise": None,
    "neutral": "Neutral",
}


def compatibility_report() -> dict[str, Any]:
    import importlib.metadata as metadata
    import transformers

    report = {
        "python": ".".join(str(part) for part in __import__("sys").version_info[:3]),
        "torch": torch.__version__,
        "torch_cuda": torch.version.cuda,
        "cuda_available": torch.cuda.is_available(),
        "transformers": transformers.__version__,
        "tokenizers": metadata.version("tokenizers"),
        "numpy": metadata.version("numpy"),
        "modernbert_available": importlib.util.find_spec("transformers.models.modernbert") is not None,
    }
    return report


class EmotionClassifier:
    def __init__(self, model_id: str = MODEL_ID) -> None:
        self.model_id = model_id
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model = None
        self.tokenizer = None
        self.thresholds = None

    def load(self) -> dict[str, Any]:
        started = time.perf_counter()
        self.tokenizer = AutoTokenizer.from_pretrained(self.model_id)
        self.model = AutoModelForSequenceClassification.from_pretrained(self.model_id)
        thresholds_path = hf_hub_download(
            repo_id=self.model_id,
            filename="thresholds.json",
        )
        with open(thresholds_path, encoding="utf-8") as thresholds_file:
            self.thresholds = json.load(thresholds_file)
        self.model.to(self.device)
        self.model.eval()
        return {
            "load_seconds": round(time.perf_counter() - started, 6),
            "device": str(self.device),
            "cuda_available": torch.cuda.is_available(),
        }

    def classify(self, text: str) -> dict[str, Any]:
        if self.model is None or self.tokenizer is None:
            raise RuntimeError("Emotion model is not loaded")

        started = time.perf_counter()
        inputs = self.tokenizer(
            text,
            return_tensors="pt",
            truncation=True,
            max_length=512,
        ).to(self.device)
        with torch.inference_mode():
            logits = self.model(**inputs).logits[0]
            probabilities = torch.sigmoid(logits).detach().cpu().tolist()

        labels = [
            str(self.model.config.id2label[index])
            for index in range(len(probabilities))
        ]
        raw_probabilities = dict(zip(labels, probabilities))
        threshold_decisions = {
            label: probability >= float(self.thresholds[label])
            for label, probability in raw_probabilities.items()
            if label in self.thresholds
        }
        mapped_scores = {emotion: [] for emotion in VOXNOVA_EMOTIONS}
        for label, probability in raw_probabilities.items():
            emotion = LABEL_TO_VOXNOVA.get(label.lower())
            if emotion is not None:
                mapped_scores[emotion].append(probability)

        mapped = {
            emotion: max(scores) if scores else None
            for emotion, scores in mapped_scores.items()
            if scores
        }
        primary = max(mapped, key=mapped.get) if mapped else "Neutral"

        return {
            "text": text,
            "raw_label_probabilities": raw_probabilities,
            "label_thresholds": {
                label: float(self.thresholds[label])
                for label in raw_probabilities
                if label in self.thresholds
            },
            "labels_above_threshold": [
                label
                for label, above_threshold in threshold_decisions.items()
                if above_threshold
            ],
            "mapped_probabilities": mapped,
            "primary_voxnova_emotion": primary,
            "inference_seconds": round(time.perf_counter() - started, 6),
        }

    def gpu_memory(self) -> dict[str, Any] | None:
        if not torch.cuda.is_available():
            return None
        return {
            "allocated_bytes": torch.cuda.memory_allocated(),
            "reserved_bytes": torch.cuda.memory_reserved(),
            "max_allocated_bytes": torch.cuda.max_memory_allocated(),
        }

    def unload(self) -> None:
        self.model = None
        self.tokenizer = None
        gc.collect()
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
