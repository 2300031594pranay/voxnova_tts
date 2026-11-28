
from TTS.api import TTS

print("Loading XTTS-v2...")

tts = TTS(
    "tts_models/multilingual/multi-dataset/xtts_v2",
    gpu=False
)

print("Generating speech...")

tts.tts_to_file(
    text="Hello! Welcome to VOXNOVA. This is my first locally generated AI speech.",
    speaker_wav="models/my_voice.wav",
    language="en",
    file_path="models/english_test.wav"
)

print("Speech generated: models/english_test.wav")
