import csv
import json
import sys
import time
from collections import Counter
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent
SERVICE_DIR = BASE_DIR.parent
sys.path.insert(0, str(SERVICE_DIR.parent))

from emotion_service.classifier import (
    EmotionClassifier,
    LABEL_TO_VOXNOVA,
    VOXNOVA_EMOTIONS,
    compatibility_report,
)


DATA_FILES = {
    "English": BASE_DIR / "english.csv",
    "Hindi": BASE_DIR / "hindi.csv",
    "Telugu": BASE_DIR / "telugu.csv",
}


def load_dataset(path: Path) -> list[dict[str, str]]:
    with path.open("r", encoding="utf-8-sig", newline="") as handle:
        rows = list(csv.DictReader(handle))
    if len(rows) < 30:
        raise ValueError(f"{path} contains only {len(rows)} rows; at least 30 required")
    return rows


def threshold_prediction(result: dict, classifier: EmotionClassifier) -> tuple[str, list[str]]:
    positive_labels = [
        label
        for label in result["labels_above_threshold"]
    ]
    candidates = {}
    for label in positive_labels:
        emotion = LABEL_TO_VOXNOVA.get(label.lower())
        if emotion in VOXNOVA_EMOTIONS and emotion != "Calm":
            candidates[emotion] = max(
                candidates.get(emotion, 0.0),
                result["raw_label_probabilities"][label],
            )

    if candidates:
        highest = max(candidates.values())
        tied = sorted(emotion for emotion, score in candidates.items() if score == highest)
        return tied[0], positive_labels
    if "neutral" in positive_labels:
        return "Neutral", positive_labels
    return "Unmapped", positive_labels


def category_metrics(expected: list[str], predicted: list[str], labels: list[str]) -> dict:
    output = {}
    for label in labels:
        tp = sum(e == label and p == label for e, p in zip(expected, predicted))
        fp = sum(e != label and p == label for e, p in zip(expected, predicted))
        fn = sum(e == label and p != label for e, p in zip(expected, predicted))
        precision = tp / (tp + fp) if tp + fp else 0.0
        recall = tp / (tp + fn) if tp + fn else 0.0
        f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
        output[label] = {
            "precision": precision,
            "recall": recall,
            "f1": f1,
            "support": sum(value == label for value in expected),
        }
    return output


def macro_metrics(per_category: dict, labels: list[str]) -> dict:
    scores = {metric: sum(per_category[label][metric] for label in labels) / len(labels)
              for metric in ("precision", "recall", "f1")}
    return scores


def confusion_matrix(expected: list[str], predicted: list[str],
                     actual_labels: list[str], predicted_labels: list[str]) -> dict:
    return {
        actual: {
            predicted_label: sum(
                e == actual and p == predicted_label
                for e, p in zip(expected, predicted)
            )
            for predicted_label in predicted_labels
        }
        for actual in actual_labels
    }


def write_report(report: dict, output: Path) -> None:
    lines = [
        "# Emotion Evaluation Report",
        "",
        "## Dataset status",
        "",
        "The annotations are provisional. No independent human reviewer has confirmed",
        "the ground-truth labels.",
        "",
        "## Macro averaging",
        "",
        "Accuracy is correct predictions divided by all samples. Per-category precision,",
        "recall, and F1 use that category's ground-truth support. Macro precision,",
        "recall, and F1 are the arithmetic means of the seven VOXNOVA categories:",
        "Happy, Sad, Angry, Fear, Excited, Calm, and Neutral. Unmapped predictions are",
        "not included as an eighth macro category.",
        "",
        "## Summary",
        "",
        "| Language | Samples | Accuracy | Macro precision | Macro recall | Macro F1 |",
        "|---|---:|---:|---:|---:|---:|",
    ]
    for language, result in report["languages"].items():
        macro = result["macro"]
        lines.append(
            f"| {language} | {result['sample_count']} | "
            f"{result['accuracy']:.6f} | {macro['precision']:.6f} | "
            f"{macro['recall']:.6f} | {macro['f1']:.6f} |"
        )
    lines.extend(["", "## Per-category metrics", "",
                  "| Language | Category | Precision | Recall | F1 | Support |",
                  "|---|---|---:|---:|---:|---:|"])
    for language, result in report["languages"].items():
        for category in VOXNOVA_EMOTIONS:
            metric = result["per_category"][category]
            lines.append(
                f"| {language} | {category} | {metric['precision']:.6f} | "
                f"{metric['recall']:.6f} | {metric['f1']:.6f} | {metric['support']} |"
            )
    lines.extend(["", "## Unsupported predictions", "",
                  "Calm is not predicted because no supplied 28-label source maps",
                  "defensibly to Calm. Unmapped positive source labels are counted separately",
                  "and do not enter the confusion matrix as an actual ground-truth category.",
                  "",
                  "Full confusion matrices, per-example records, and unmapped label counts",
                  "are in `metrics.json`."])
    output.write_text("\n".join(lines) + "\n", encoding="utf-8")


def evaluate_language(classifier: EmotionClassifier, language: str, rows: list[dict]) -> dict:
    expected = []
    predicted = []
    records = []
    unmapped_counts = Counter()

    for row in rows:
        result = classifier.classify(row["text"])
        prediction, positive_labels = threshold_prediction(result, classifier)
        expected.append(row["expected_label"])
        predicted.append(prediction)
        for label in positive_labels:
            if LABEL_TO_VOXNOVA.get(label.lower()) is None and label != "neutral":
                unmapped_counts[label] += 1
        records.append({
            "text": row["text"],
            "expected": row["expected_label"],
            "predicted": prediction,
            "example_type": row["example_type"],
            "positive_labels": positive_labels,
        })

    accuracy = sum(a == b for a, b in zip(expected, predicted)) / len(expected)
    per_category = category_metrics(expected, predicted, [*VOXNOVA_EMOTIONS, "Unmapped"])
    macro = macro_metrics(per_category, list(VOXNOVA_EMOTIONS))
    predicted_labels = [*VOXNOVA_EMOTIONS, "Unmapped"]
    confusion = confusion_matrix(expected, predicted, list(VOXNOVA_EMOTIONS), predicted_labels)
    return {
        "sample_count": len(rows),
        "accuracy": accuracy,
        "macro": macro,
        "per_category": per_category,
        "macro_definition": (
            "Arithmetic mean of the seven VOXNOVA categories (Happy, Sad, Angry, "
            "Fear, Excited, Calm, Neutral). Calm and other zero-support categories "
            "are scored as zero when no predictions exist. Unmapped is excluded."
        ),
        "confusion_matrix": confusion,
        "unmapped_positive_label_counts": dict(sorted(unmapped_counts.items())),
        "records": records,
    }


def main() -> int:
    datasets = {language: load_dataset(path) for language, path in DATA_FILES.items()}
    classifier = EmotionClassifier()
    started = time.perf_counter()
    load = classifier.load()
    load["wall_clock_seconds"] = round(time.perf_counter() - started, 6)

    report = {
        "model_id": classifier.model_id,
        "load": load,
        "compatibility": compatibility_report(),
        "languages": {},
        "notes": {
            "probabilities": "Raw sigmoid outputs; supplied model thresholds are applied, not calibrated confidence.",
            "calm": "No original model label maps defensibly to Calm.",
            "telugu": "Telugu is not listed among the model card's supported/training languages; these results are not evidence of general Telugu reliability.",
        },
    }
    for language, rows in datasets.items():
        started = time.perf_counter()
        report["languages"][language] = evaluate_language(classifier, language, rows)
        report["languages"][language]["evaluation_seconds"] = round(time.perf_counter() - started, 6)

    report["gpu_memory"] = classifier.gpu_memory()
    classifier.unload()
    output = BASE_DIR / "metrics.json"
    output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    write_report(report, BASE_DIR / "report.md")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
