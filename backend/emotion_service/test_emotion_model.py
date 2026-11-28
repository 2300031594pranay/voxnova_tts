import json

try:
    from .classifier import compatibility_report, EmotionClassifier
except ImportError:
    from classifier import compatibility_report, EmotionClassifier


SAMPLES = [
    ("English", "I received wonderful news and I am overjoyed!"),
    ("English", "I feel deeply sad and disappointed."),
    ("English", "I am furious; this is completely unacceptable!"),
    ("English", "I am terrified that something may go wrong."),
    ("English", "I am thrilled to start this new adventure!"),
    ("English", "I am calm and everything feels peaceful."),
    ("English", "The meeting starts at ten tomorrow."),

    ("Hindi", "मुझे यह शानदार खबर मिलकर बहुत खुशी हुई!"),
    ("Hindi", "मैं बहुत दुखी और निराश महसूस कर रहा हूं।"),
    ("Hindi", "मुझे बहुत गुस्सा आ रहा है, यह बिल्कुल अस्वीकार्य है!"),
    ("Hindi", "मुझे डर है कि कुछ गलत हो सकता है।"),
    ("Hindi", "मुझे यह नया सफ़र शुरू करके बहुत उत्साह हो रहा है!"),
    ("Hindi", "मैं शांत हूं और सब कुछ शांत है।"),
    ("Hindi", "बैठक कल सुबह दस बजे शुरू होगी।"),

    ("Telugu", "ఈ అద్భుతమైన వార్త విని నేను చాలా సంతోషంగా ఉన్నాను!"),
    ("Telugu", "నాకు ఎంతో బాధగా ఉంది, నేను నిరాశగా ఉన్నాను।"),
    ("Telugu", "ఇది అసహ్యకరమైన విషయం, నాకు చాలా కోపం వచ్చింది!"),
    ("Telugu", "ఏదైనా తప్పు జరిగితే అని నాకు భయంగా ఉంది."),
    ("Telugu", "ఈ కొత్త ప్రయాణం ప్రారంభించడానికి నేను ఎంతో ఉత్సాహంగా ఉన్నాను!"),
    ("Telugu", "నేను ప్రశాంతంగా ఉన్నాను, ప్రతిదీ спокойంగా ఉంది."),
    ("Telugu", "సభ రేపు ఉదయం పదిగంటలకు ప్రారంభమవుతుంది."),
]


def main() -> int:
    print(json.dumps({"compatibility": compatibility_report()}, ensure_ascii=False, indent=2))
    classifier = EmotionClassifier()
    try:
        load_info = classifier.load()
    except Exception as exc:
        print(json.dumps({
            "status": "load_failed",
            "error_type": type(exc).__name__,
            "error": str(exc),
        }, ensure_ascii=False, indent=2))
        return 1

    print(json.dumps({"load": load_info}, ensure_ascii=False, indent=2))
    if hasattr(classifier.model, "config"):
        print(json.dumps({"labels": classifier.model.config.id2label}, ensure_ascii=False, indent=2))

    for language, text in SAMPLES:
        try:
            result = classifier.classify(text)
            result["language"] = language
            print(json.dumps(result, ensure_ascii=False, indent=2))
        except Exception as exc:
            print(json.dumps({
                "language": language,
                "text": text,
                "status": "inference_failed",
                "error_type": type(exc).__name__,
                "error": str(exc),
            }, ensure_ascii=False, indent=2))

    print(json.dumps({"gpu_memory": classifier.gpu_memory()}, ensure_ascii=False, indent=2))
    classifier.unload()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
