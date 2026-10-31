// Normalize real model labels into motion families; never invent an emotion.
export function emotionMotion(emotion: string) {
  const label = emotion.toLowerCase().trim();
  if (["happy", "happiness", "joy", "joyful"].includes(label)) return "happy";
  if (["sad", "sadness", "sorrow"].includes(label)) return "sad";
  if (["angry", "anger"].includes(label)) return "angry";
  if (["excited", "excitement", "enthusiastic"].includes(label)) return "excited";
  if (["calm", "relaxed", "peaceful"].includes(label)) return "calm";
  if (["fear", "fearful", "afraid", "anxious"].includes(label)) return "fear";
  return "neutral";
}