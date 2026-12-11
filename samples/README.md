# Code samples

One small, self-contained module from the private RetailIt codebase, published as a sample of how I write and test logic.

| File | What it is |
|---|---|
| `managerPin.ts` | Pure helpers for the manager-PIN flow: input validation, parsing backend refusals (`invalid`, `required`, `locked`), and `runWithManagerPin`, which re-asks on a wrong PIN and stops when the PIN is locked. No React, no Tauri. |
| `managerPin.test.ts` | 10 tests with a scripted fake prompter (wrong PIN then right PIN, lock-out, cancel, empty PIN not looped, structured and plain-string errors). |

The real PIN check (hashing, lock-out timer, audit log) lives in the Rust backend. This file only handles what the screen does with the backend's answer.

## Run the tests

Node 22 or newer, no install needed:

```bash
node --test --experimental-strip-types managerPin.test.ts
```

Expected: `# tests 10`, `# pass 10`.
