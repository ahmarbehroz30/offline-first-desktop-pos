# Case study: two hard problems in a local-first POS

## 1. Returns without rewriting history

**Problem.** A customer returns 3 of 10 units from a bill that was partly paid on khata (credit). The shop owner also needs "void" for mistakes. If the original sale is edited, old reports change and the cash drawer no longer adds up.

**Options considered**
- *Edit the sale.* Simple, but it destroys the audit trail and changes past reports.
- *Delete the sale.* Same problem, plus broken ledgers.
- *Separate return record (chosen).* The sale stays untouched. A return is a new row that points to it. Void is just a full return.

**Details that mattered**
- Money goes first to the customer's khata balance, then to cash. Balance never goes below zero.
- Reports, dashboard, cash close and customer ledger all subtract returns, counted on the return date.
- The "refund preview" in the dialog and the real save call the same Rust function, so the number shown is the number paid. An earlier version used an approximate preview; replacing it with the shared calculation removed any chance of a mismatch.
- The return maths has its own test module with 12 tests (`returns_math_tests.rs`, about 800 lines of fixtures and checks).

## 2. Restoring a backup while the database is open

**Problem.** A desktop app holds its SQLite file open. Replacing the file while running is unreliable on Windows.

**Approach.** Restore is staged. The chosen backup is copied beside the live file and a small "pending restore" note is written. At the next start, before the database plugin opens the pool, a tiny plugin swaps the files and keeps the old database as a safety copy. The outcome is written to a log and shown to the user as a notice.

**What went wrong during testing (and the fix).** The first live restore did not take effect. Adding a restore log showed the swap was skipped. A second attempt failed with "file in use" because three app instances had been started during the wait. The fix was a more robust Windows swap and a persistent result notice. I also changed my test routine so it never launches a second instance. A restore on a single clean instance then worked end to end.

**Takeaway.** For file-level restore, make the failure visible (log plus on-screen notice) before trying to make it clever.
