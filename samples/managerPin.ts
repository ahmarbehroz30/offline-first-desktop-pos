// Manager PIN helpers shared by the settings card, the PIN popup and the billing flow.
// Pure functions only (no React, no Tauri) so they can be unit-tested with `npm test`.

export const MANAGER_PIN_MIN_LENGTH = 4;
export const MANAGER_PIN_MAX_LENGTH = 6;

/** Wrong guesses in a row before the backend locks the PIN, and for how long. */
export const MANAGER_PIN_MAX_ATTEMPTS = 5;
export const MANAGER_PIN_LOCK_SECONDS = 30;

/** Stable machine codes sent by the backend (`db::security`). */
export const MANAGER_PIN_REQUIRED = "MANAGER_PIN_REQUIRED";
export const INVALID_MANAGER_PIN = "INVALID_MANAGER_PIN";
export const MANAGER_PIN_LOCKED = "MANAGER_PIN_LOCKED";

export type ManagerPinFailure =
  | { kind: "required" }
  | { kind: "invalid" }
  | { kind: "locked"; seconds: number };

export const WRONG_PIN_MESSAGE = `Wrong PIN. After ${MANAGER_PIN_MAX_ATTEMPTS} wrong attempts in a row the PIN is locked for ${MANAGER_PIN_LOCK_SECONDS} s.`;

export function lockedMessage(seconds: number): string {
  return `Too many attempts, try again in ${seconds} s`;
}

/** 4 to 6 digits, nothing else. */
export function isValidManagerPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin);
}

/** Keeps digits only and caps the length (for the numeric PIN inputs). */
export function sanitizePinInput(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, MANAGER_PIN_MAX_LENGTH);
}

function rawMessage(error: unknown): string {
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }
  return "";
}

/**
 * Recognises a manager-PIN refusal from the backend. It arrives either as the plain code
 * string (`INVALID_MANAGER_PIN`, `MANAGER_PIN_LOCKED:12`) or, from the khata sale command,
 * as a structured `{ code, retry_after_seconds }` object. Anything else returns `null`.
 */
export function parseManagerPinFailure(error: unknown): ManagerPinFailure | null {
  if (typeof error === "object" && error !== null && !(error instanceof Error)) {
    const body = error as { code?: unknown; retry_after_seconds?: unknown };
    if (typeof body.code === "string") {
      if (body.code === INVALID_MANAGER_PIN) return { kind: "invalid" };
      if (body.code === MANAGER_PIN_REQUIRED) return { kind: "required" };
      if (body.code === MANAGER_PIN_LOCKED) {
        const s = body.retry_after_seconds;
        return {
          kind: "locked",
          seconds: typeof s === "number" && s > 0 ? Math.ceil(s) : MANAGER_PIN_LOCK_SECONDS,
        };
      }
    }
  }
  const text = rawMessage(error);
  const locked = /MANAGER_PIN_LOCKED(?::(\d+))?/.exec(text);
  if (locked) {
    const s = locked[1] ? Number.parseInt(locked[1], 10) : MANAGER_PIN_LOCK_SECONDS;
    return { kind: "locked", seconds: s > 0 ? s : MANAGER_PIN_LOCK_SECONDS };
  }
  if (text.includes(INVALID_MANAGER_PIN)) return { kind: "invalid" };
  if (text.includes(MANAGER_PIN_REQUIRED)) return { kind: "required" };
  return null;
}

/** Human text for a failed PIN command (settings forms): codes become sentences. */
export function managerPinErrorText(error: unknown): string {
  const failure = parseManagerPinFailure(error);
  if (failure?.kind === "locked") return lockedMessage(failure.seconds);
  if (failure?.kind === "invalid") return "Wrong PIN.";
  if (failure?.kind === "required") return "Enter the manager PIN.";
  const text = rawMessage(error).trim();
  return text || "Something went wrong. Please try again.";
}

/** What `runWithManagerPin` needs from the UI. */
export interface ManagerPinPrompter {
  /**
   * Resolves with the PIN the user typed, `""` when no PIN is set (nothing is shown), or
   * `null` when the user cancelled. `error` is shown under the input when re-asking.
   */
  requestPin(actionLabel: string, error: string | null): Promise<string | null>;
  /** Shows the lock message; resolves when the user closes it. */
  showLocked(actionLabel: string, message: string): Promise<void>;
}

/**
 * Asks for the manager PIN and runs `run(pin)`. If the backend answers `INVALID_MANAGER_PIN`
 * the prompt re-opens with "Wrong PIN"; on `MANAGER_PIN_LOCKED` it shows the wait time and
 * stops. Returns `null` when the user cancels or the PIN is locked. Errors that are not PIN
 * refusals propagate to the caller untouched.
 */
export async function runWithManagerPin<T>(
  prompter: ManagerPinPrompter,
  actionLabel: string,
  run: (pin: string) => Promise<T>,
): Promise<T | null> {
  let error: string | null = null;
  for (;;) {
    const pin = await prompter.requestPin(actionLabel, error);
    if (pin === null) return null;
    try {
      return await run(pin);
    } catch (caught) {
      const failure = parseManagerPinFailure(caught);
      if (!failure) throw caught;
      if (failure.kind === "locked") {
        await prompter.showLocked(actionLabel, lockedMessage(failure.seconds));
        return null;
      }
      // Nothing was typed (no PIN was set a moment ago) yet the backend wants one: do not loop
      // on an empty prompt that was never shown, surface the refusal instead.
      if (pin === "") throw caught;
      error = failure.kind === "invalid" ? WRONG_PIN_MESSAGE : null;
    }
  }
}

/** Label shown in "Recent protected actions". Unknown actions fall back to the raw code. */
export function securityActionLabel(action: string): string {
  const labels: Record<string, string> = {
    khata_override: "Credit limit override",
    manager_pin_set: "Manager PIN set",
    manager_pin_change: "Manager PIN changed",
    manager_pin_remove: "Manager PIN removed",
  };
  return labels[action] ?? action.replace(/_/g, " ");
}

export function securityOutcomeLabel(outcome: string): string {
  const labels: Record<string, string> = {
    allowed: "Allowed",
    allowed_no_pin: "Allowed (no PIN set)",
    denied: "Denied",
  };
  return labels[outcome] ?? outcome;
}
