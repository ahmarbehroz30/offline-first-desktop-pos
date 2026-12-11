# Architecture

![Architecture](architecture.svg)

## How a request flows

1. The React screen (for example Billing) calls a typed wrapper in `src/db/queries/`.
2. The wrapper calls a Tauri **command** (`invoke`). There are 95 commands in the Rust backend.
3. The command opens the local SQLite database, runs the rule inside a transaction, and returns plain data or a stable error code (`INVALID_MANAGER_PIN`, `MANAGER_PIN_LOCKED`, and so on).
4. The screen shows the result. It never decides a money or permission rule on its own.

## Layers

| Layer | Technology | Responsibility |
|---|---|---|
| UI | React 19, TypeScript, Tailwind 4, shadcn/Radix | Screens, keyboard flow, printing previews, theme (light, dark, system) |
| Pure helpers | TypeScript | Formatting, discount maths, date ranges, PIN prompt flow, CSV export. Unit-tested with Node's built-in runner |
| Backend | Rust (Tauri v2) | All business rules, money maths, permissions, reports, backup, licensing, printing |
| Storage | SQLite (bundled) | One local database file, 26 versioned migrations, indexes added for report queries |
| Peripherals | ESC/POS and system printers, barcode labels | Thermal receipts, A4 invoices, barcode labels |
| Optional services | Invoice OCR via a configurable LLM API; WhatsApp click-to-chat | Both are opt-in and never required for selling |

## Design choices

**Local-first.** A shop must keep selling when the internet is down, so the database lives on the shop's PC. Cloud sync is planned (an outbox table already exists) but is not built yet.

**Rules in Rust, not in the screen.** Permission checks, return maths and report maths run in the backend. A UI bug cannot bypass them, and they can be unit-tested without a window.

**Integer money.** Every amount is stored as whole paisa (integer). No floating point anywhere near money.

**Append-only history.** A sale is never edited. A return or void is a new record that points at the sale. Reports count a return on the day it happened.

**Staged restore.** Restoring a backup cannot swap the database while the app has it open, so the file is staged and swapped at the next start, before the database plugin opens it. See the [case study](returns-void-and-restore-case-study.md).
