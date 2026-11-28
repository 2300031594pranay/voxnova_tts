#!/usr/bin/env python3
import argparse
import importlib
import json
import sys
import time
import types
from pathlib import Path

import torch
import transformers
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer


MODEL_DIR = Path("/home/pranay_balaji/models/indictrans2")
PROCESSOR_SOURCE = Path("/tmp/IndicTransToolkit-source/IndicTransToolkit")
MODELS = {
    "en-indic": MODEL_DIR / "indictrans2-en-indic-dist-200M",
    "indic-en": MODEL_DIR / "indictrans2-indic-en-dist-200M",
    "indic-indic": MODEL_DIR / "indictrans2-indic-indic-dist-320M",
}
LANG_CODES = {
    "English": "eng_Latn",
    "Telugu": "tel_Telu",
    "Hindi": "hin_Deva",
}
SAMPLES = {
    "English": "Today is a beautiful day. I am happy to learn something new.",
    "Telugu": "ఈ రోజు చాలా మంచి రోజు. నేను కొత్త విషయాలు నేర్చుకోవడం ఆనందంగా ఉంది.",
    "Hindi": "आज बहुत अच्छा दिन है। मुझे कुछ नया सीखकर खुशी हो रही है।",
}
TESTS = [
    ("English", "Telugu", "en-indic"),
    ("English", "Hindi", "en-indic"),
    ("Telugu", "English", "indic-en"),
    ("Hindi", "English", "indic-en"),
    ("Telugu", "Hindi", "indic-indic"),
    ("Hindi", "Telugu", "indic-indic"),
    ("English", "English", None),
]


def load_processor():
    package = types.ModuleType("IndicTransToolkit")
    package.__path__ = [str(PROCESSOR_SOURCE)]
    sys.modules["IndicTransToolkit"] = package
    module = importlib.import_module("IndicTransToolkit.processor")
    return module.IndicProcessor(inference=True)


def inspect_checkpoint(path):
    print(f"\nInspecting {path}")
    required = ["config.json", "tokenizer_config.json", "model.safetensors"]
    missing = [name for name in required if not (path / name).is_file()]
    if missing:
        raise FileNotFoundError(f"Missing files: {', '.join(missing)}")
    for name in ("config.json", "tokenizer_config.json"):
        with (path / name).open(encoding="utf-8") as handle:
            data = json.load(handle)
        print(
            f"{name}: architecture={data.get('architectures')}; "
            f"tokenizer_class={data.get('tokenizer_class')}; "
            f"transformers_version={data.get('transformers_version')}"
        )


def load_model(path, device):
    print(f"Loading tokenizer and model from {path}")
    tokenizer = AutoTokenizer.from_pretrained(
        str(path), trust_remote_code=True, local_files_only=True
    )
    model = AutoModelForSeq2SeqLM.from_pretrained(
        str(path),
        trust_remote_code=True,
        local_files_only=True,
    )
    model.to(device)
    model.half() if device.type == "cuda" else None
    model.eval()
    return tokenizer, model


def translate(processor, tokenizer, model, device, text, src_lang, tgt_lang):
    prepared = processor.preprocess_batch(
        [text], src_lang=src_lang, tgt_lang=tgt_lang
    )
    inputs = tokenizer(
        prepared,
        return_tensors="pt",
        padding=True,
        truncation=True,
        max_length=256,
        return_attention_mask=True,
    ).to(device)
    with torch.inference_mode():
        generated = model.generate(
            **inputs,
            use_cache=True,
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
    return processor.postprocess_batch(decoded, lang=tgt_lang)[0]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--short-en-te", action="store_true")
    args = parser.parse_args()

    print(f"Python: {sys.version.split()[0]}")
    print(f"PyTorch: {torch.__version__}")
    print(f"CUDA build: {torch.version.cuda}")
    print(f"Transformers: {transformers.__version__}")
    print(f"CUDA available: {torch.cuda.is_available()}")

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    processor = load_processor()

    requested = TESTS if not args.short_en_te else [("English", "Telugu", "en-indic")]
    loaded = {}
    for src_name, tgt_name, direction in requested:
        if direction and direction not in loaded:
            inspect_checkpoint(MODELS[direction])
            loaded[direction] = load_model(MODELS[direction], device)
        if src_name == tgt_name:
            text = SAMPLES[src_name]
            print(json.dumps({
                "source_language": src_name,
                "target_language": tgt_name,
                "source": text,
                "translation": text,
                "model": "identity (no model)",
                "seconds": 0.0,
                "gpu": device.type == "cuda",
            }, ensure_ascii=False, indent=2))
            continue
        tokenizer, model = loaded[direction]
        text = SAMPLES[src_name]
        start = time.perf_counter()
        output = translate(
            processor,
            tokenizer,
            model,
            device,
            text,
            LANG_CODES[src_name],
            LANG_CODES[tgt_name],
        )
        elapsed = time.perf_counter() - start
        print(json.dumps({
            "source_language": src_name,
            "target_language": tgt_name,
            "source": text,
            "translation": output,
            "model": str(MODELS[direction]),
            "seconds": round(elapsed, 3),
            "gpu": device.type == "cuda",
        }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
