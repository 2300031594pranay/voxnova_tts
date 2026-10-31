import { describe, expect, it } from "vitest";
import { claimIntro, introDuration } from "@/lib/motion-policy";

describe("Brand intro rules", () => {
  it("plays once per browser session, not once per navigation", () => {
    const values = new Map<string, string>();
    const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
    expect(claimIntro(storage)).toBe(true);
    expect(claimIntro(storage)).toBe(false);
  });
  it("uses a 3–4 second cinematic intro", () => {
    expect(introDuration(false)).toBe(3800);
  });
  it("provides a short reduced-motion alternative", () => {
    expect(introDuration(true)).toBe(650);
  });
});