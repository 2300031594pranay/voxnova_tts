export const INTRO_SESSION_KEY = "voxnova-intro-seen";
export const INTRO_DURATION_MS = 3800;
export const REDUCED_INTRO_DURATION_MS = 650;

export function claimIntro(storage: Pick<Storage, "getItem" | "setItem">): boolean {
  try {
    if (storage.getItem(INTRO_SESSION_KEY)) return false;
    storage.setItem(INTRO_SESSION_KEY, "true");
    return true;
  } catch {
    // Unavailable storage must not cause repeated navigation intros.
    return true;
  }
}

export function introDuration(reduced: boolean) {
  return reduced ? REDUCED_INTRO_DURATION_MS : INTRO_DURATION_MS;
}