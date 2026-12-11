import assert from "node:assert/strict";
import { test } from "node:test";

import {
  WRONG_PIN_MESSAGE,
  isValidManagerPin,
  lockedMessage,
  managerPinErrorText,
  parseManagerPinFailure,
  runWithManagerPin,
  sanitizePinInput,
  type ManagerPinPrompter,
} from "./managerPin.ts";

/** Prompter that answers from a script and records what the user would have seen. */
function scripted(answers: Array<string | null>) {
  const shown: Array<{ label: string; error: string | null }> = [];
  const locked: string[] = [];
  const prompter: ManagerPinPrompter = {
    async requestPin(label, error) {
      shown.push({ label, error });
      if (answers.length === 0) throw new Error("prompted more often than expected");
      return answers.shift() as string | null;
    },
    async showLocked(_label, message) {
      locked.push(message);
    },
  };
  return { prompter, shown, locked };
}

test("pin format: 4 to 6 digits only", () => {
  for (const ok of ["1234", "12345", "123456", "0000"]) assert.equal(isValidManagerPin(ok), true);
  for (const bad of ["", "123", "1234567", "12a4", "12 34", "-123"]) {
    assert.equal(isValidManagerPin(bad), false, bad);
  }
  assert.equal(sanitizePinInput("12a3-4 5678"), "123456");
});

test("parses plain codes, lock seconds and structured khata errors", () => {
  assert.deepEqual(parseManagerPinFailure("INVALID_MANAGER_PIN"), { kind: "invalid" });
  assert.deepEqual(parseManagerPinFailure("MANAGER_PIN_REQUIRED"), { kind: "required" });
  assert.deepEqual(parseManagerPinFailure("MANAGER_PIN_LOCKED:12"), { kind: "locked", seconds: 12 });
  assert.deepEqual(parseManagerPinFailure(new Error("x INVALID_MANAGER_PIN")), { kind: "invalid" });
  assert.deepEqual(parseManagerPinFailure({ code: "INVALID_MANAGER_PIN" }), { kind: "invalid" });
  assert.deepEqual(
    parseManagerPinFailure({ code: "MANAGER_PIN_LOCKED", retry_after_seconds: 7 }),
    { kind: "locked", seconds: 7 },
  );
  assert.equal(parseManagerPinFailure("disk is full"), null);
  assert.equal(parseManagerPinFailure({ code: "CREDIT_LIMIT_EXCEEDED" }), null);
  assert.equal(parseManagerPinFailure(undefined), null);
});

test("error text for settings forms", () => {
  assert.equal(managerPinErrorText("MANAGER_PIN_LOCKED:9"), lockedMessage(9));
  assert.equal(managerPinErrorText("Current PIN is incorrect"), "Current PIN is incorrect");
  assert.equal(managerPinErrorText(undefined), "Something went wrong. Please try again.");
});

test("withManagerPin: no PIN set -> run once with an empty PIN, nothing re-asked", async () => {
  const { prompter, shown } = scripted([""]);
  const seen: string[] = [];
  const result = await runWithManagerPin(prompter, "Override credit limit", async (pin) => {
    seen.push(pin);
    return "done";
  });
  assert.equal(result, "done");
  assert.deepEqual(seen, [""]);
  assert.equal(shown.length, 1);
});

test("withManagerPin: cancel returns null and never runs", async () => {
  const { prompter } = scripted([null]);
  let ran = false;
  const result = await runWithManagerPin(prompter, "X", async () => {
    ran = true;
    return 1;
  });
  assert.equal(result, null);
  assert.equal(ran, false);
});

test("withManagerPin: wrong PIN re-opens the prompt with 'Wrong PIN', then succeeds", async () => {
  const { prompter, shown } = scripted(["1111", "2222"]);
  const seen: string[] = [];
  const result = await runWithManagerPin(prompter, "Void sale", async (pin) => {
    seen.push(pin);
    if (pin !== "2222") throw "INVALID_MANAGER_PIN";
    return "ok";
  });
  assert.equal(result, "ok");
  assert.deepEqual(seen, ["1111", "2222"]);
  assert.equal(shown[0].error, null);
  assert.equal(shown[1].error, WRONG_PIN_MESSAGE);
  assert.match(shown[1].error ?? "", /^Wrong PIN/);
  assert.equal(shown[1].label, "Void sale");
});

test("withManagerPin: the user can cancel after a wrong PIN", async () => {
  const { prompter } = scripted(["1111", null]);
  const result = await runWithManagerPin(prompter, "X", async () => {
    throw { code: "INVALID_MANAGER_PIN" };
  });
  assert.equal(result, null);
});

test("withManagerPin: locked shows the wait time and stops", async () => {
  const { prompter, shown, locked } = scripted(["1111", "2222"]);
  let calls = 0;
  const result = await runWithManagerPin(prompter, "X", async () => {
    calls += 1;
    throw "MANAGER_PIN_LOCKED:30";
  });
  assert.equal(result, null);
  assert.equal(calls, 1);
  assert.deepEqual(locked, ["Too many attempts, try again in 30 s"]);
  assert.equal(shown.length, 1, "no further prompt after a lock");
});

test("withManagerPin: other errors propagate untouched", async () => {
  const { prompter } = scripted(["1234"]);
  await assert.rejects(
    runWithManagerPin(prompter, "X", async () => {
      throw new Error("disk is full");
    }),
    /disk is full/,
  );
});

test("withManagerPin: a PIN refusal for an empty (never shown) PIN is surfaced, not looped", async () => {
  const { prompter, shown } = scripted([""]);
  await assert.rejects(
    runWithManagerPin(prompter, "X", async () => {
      throw "MANAGER_PIN_REQUIRED";
    }),
  );
  assert.equal(shown.length, 1);
});
