import { describe, expect, it } from "vitest";
import { clampSeek, detectAudioFormat, formatAudioTime, PLAYBACK_SPEEDS } from "@/lib/audio-player";

describe("Studio audio controls", () => {
  it("offers exactly the five requested playback speeds", () => {
    expect(PLAYBACK_SPEEDS).toEqual([0.75, 1, 1.25, 1.5, 2]);
  });
  it("keeps seeking inside the real audio bounds", () => {
    expect(clampSeek(-0.5)).toBe(0);
    expect(clampSeek(1.5)).toBe(1);
    expect(clampSeek(0.35)).toBe(0.35);
  });
  it("recognizes WAV returned with generic content type", () => {
    expect(detectAudioFormat("application/octet-stream", "RIFF", "WAVE")).toBe("WAV");
  });
  it("recognizes MP3 without relabeling unknown audio", () => {
    expect(detectAudioFormat("audio/mpeg")).toBe("MP3");
    expect(detectAudioFormat("audio/ogg")).toBe("Audio");
  });
  it("formats actual duration and rejects unknown duration", () => {
    expect(formatAudioTime(125.9)).toBe("2:05");
    expect(formatAudioTime(Infinity)).toBe("0:00");
  });
});