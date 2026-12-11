# Security model

Described at pattern level only. No keys, paths or internal values are published.

| Area | Approach |
|---|---|
| Sign-in | Optional shop login. Passwords are hashed with Argon2, never stored in plain text |
| Manager PIN | 4 to 6 digits, hashed. Needed for sensitive actions such as a credit-limit override. After 5 wrong tries in a row the PIN locks for 30 seconds. The check runs in the Rust backend, not in the screen |
| Audit log | Every protected action is recorded with its outcome (allowed, allowed with no PIN set, denied). The last events are visible in Settings |
| Licensing | Licenses are signed with Ed25519 and verified on the device, so activation works offline. The signing key never ships with the app |
| Backups | A backup is a consistent SQLite snapshot. Machine secrets (license activation, API keys) are removed from the copy only, so a backup file is safe to move to a USB stick |
| Destructive actions | Restore and "clear test data" take an automatic safety backup first. Clearing data also needs a typed confirmation phrase and the login password when one is set |
| API keys | Keys for the optional OCR service are stored locally and excluded from backups |
| Input and data | Money is integer paisa. SQL uses bound parameters |

## What is not built yet

- Several staff accounts with different roles. Today there is one shop owner role plus the manager PIN. Full cashier accounts are planned.
- Encryption of backup files with a password (postponed).
- Cloud sync and its access rules (planned).
