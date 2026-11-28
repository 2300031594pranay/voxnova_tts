import argparse
import json
import sys
from pathlib import Path


SAMPLES = Path(__file__).with_name("voice_candidate_samples.json")
ENDPOINT = "https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(
        description="Print ElevenLabs payload plans for candidate voices without making provider requests."
    )
    parser.add_argument("--language", choices=("Hindi", "Telugu"), required=True)
    parser.add_argument("--voice-id", required=True)
    parser.add_argument("--model", choices=("eleven_multilingual_v2", "eleven_v4"), required=True)
    args = parser.parse_args()

    samples = json.loads(SAMPLES.read_text(encoding="utf-8"))
    language_code = {"Hindi": "hi", "Telugu": "te"}.get(args.language)
    payload = {
        "text": samples[args.language],
        "model_id": args.model,
        "voice_settings": {
            "stability": 0.5,
            "similarity_boost": 0.75,
            "style": 0.0,
            "use_speaker_boost": True,
        },
    }
    if args.model == "eleven_v4":
        payload["language_code"] = language_code

    print(json.dumps({
        "endpoint": ENDPOINT.format(voice_id=args.voice_id),
        "payload": payload,
    }, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
