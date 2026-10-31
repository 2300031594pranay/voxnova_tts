import { expect, it } from "vitest";
import { emotionMotion } from "@/lib/emotion-motion";

it.each([ ["Happy", "happy"], ["joy", "happy"], ["Sad", "sad"], ["Angry", "angry"], ["Excited", "excited"], ["Calm", "calm"], ["Fear", "fear"], ["Neutral", "neutral"] ])("uses the detected %s emotion for its motion family", (input, expected) => {
  expect(emotionMotion(input)).toBe(expected);
});
it("keeps unrecognized emotions stable instead of randomly assigning a mood", () => {
  expect(emotionMotion("unknown")).toBe("neutral");
});