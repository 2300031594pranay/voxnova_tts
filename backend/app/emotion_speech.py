NEUTRAL_VOICE_SETTINGS = {
    "stability": 0.5,
    "similarity_boost": 0.75,
    "style": 0.5,
    "use_speaker_boost": True,
}

EMOTION_VOICE_SETTINGS = {
    "Happy": {
        "stability": 0.45,
        "similarity_boost": 0.75,
        "style": 0.65,
        "use_speaker_boost": True,
    },
    "Sad": {
        "stability": 0.60,
        "similarity_boost": 0.80,
        "style": 0.35,
        "use_speaker_boost": True,
    },
    "Angry": {
        "stability": 0.45,
        "similarity_boost": 0.80,
        "style": 0.65,
        "use_speaker_boost": True,
    },
    "Fear": {
        "stability": 0.60,
        "similarity_boost": 0.75,
        "style": 0.55,
        "use_speaker_boost": True,
    },
    "Excited": {
        "stability": 0.45,
        "similarity_boost": 0.75,
        "style": 0.65,
        "use_speaker_boost": True,
    },
    "Calm": {
        "stability": 0.70,
        "similarity_boost": 0.80,
        "style": 0.30,
        "use_speaker_boost": True,
    },
    "Neutral": NEUTRAL_VOICE_SETTINGS,
}


def normalize_emotion(value: object) -> str:
    if not isinstance(value, str):
        return "Neutral"
    normalized = value.strip().capitalize()
    return normalized if normalized in EMOTION_VOICE_SETTINGS else "Neutral"


def voice_settings_for_emotion(value: object) -> dict:
    return dict(EMOTION_VOICE_SETTINGS[normalize_emotion(value)])


def conservative_indic_voice_settings(value: object) -> dict:
    settings = voice_settings_for_emotion(value)
    settings["stability"] = min(max(settings["stability"], 0.45), 0.65)
    settings["similarity_boost"] = min(max(settings["similarity_boost"], 0.75), 0.80)
    settings["style"] = min(settings["style"], 0.30)
    return settings
