# RetailIt: Offline-First Desktop POS & Inventory

**A fast desktop point-of-sale for small and mid-size shops: billing, stock, khata (credit) ledgers, returns, cash register and reports, all working without internet.**

Built with Rust and React. Money is exact (integer paisa), history is never rewritten, and every sensitive action is checked in the backend.

![Tauri v2](https://img.shields.io/badge/Tauri-v2-24C8DB?logo=tauri)
![Rust](https://img.shields.io/badge/Backend-Rust-000000?logo=rust)
![React 19](https://img.shields.io/badge/UI-React%2019%20%2B%20TypeScript-3178C6?logo=react)
![SQLite](https://img.shields.io/badge/Storage-SQLite-003B57?logo=sqlite)
![Tests](https://img.shields.io/badge/tests-225%20Rust%20%2B%2018%20TS-brightgreen)
![Status](https://img.shields.io/badge/status-in%20active%20development-orange)

> **Work in progress.** RetailIt is still under active development (version 0.1.1, first commit 27 Aug 2026, 49 commits so far). This repository is the public showcase: screenshots, architecture, engineering notes and one code sample. The full source code is private. See [Project status](#project-status) for what is done and what is next.

## Screenshots

All screenshots use demo data (shop renamed "Demo Mart"). Light theme first, then dark.

### Light theme

**Dashboard: today's sales, profit, cash in drawer**

![Dashboard: today's sales, profit, cash in drawer](docs/screenshots/light-07-dashboard.jpg)

**Billing: fast cart with keyboard shortcuts, cash or credit (khata)**

![Billing: fast cart with keyboard shortcuts, cash or credit (khata)](docs/screenshots/light-01-billing-cart.jpg)

**Invoice preview with product images**

![Invoice preview with product images](docs/screenshots/light-02-invoice-preview.jpg)

**Products with images, stock and barcodes**

![Products with images, stock and barcodes](docs/screenshots/light-03-products.jpg)

**Add product: image, barcode, pricing and stock in one dialog**

![Add product: image, barcode, pricing and stock in one dialog](docs/screenshots/light-04-new-product.jpg)

**Customers with credit limits**

![Customers with credit limits](docs/screenshots/light-05-customers.jpg)

**Customer ledger (khata)**

![Customer ledger (khata)](docs/screenshots/light-06-customer-ledger.jpg)

**Sale detail**

![Sale detail](docs/screenshots/light-09-sale-detail.jpg)

**Returns: partial refund, back-to-stock choice, reason required**

![Returns: partial refund, back-to-stock choice, reason required](docs/screenshots/light-10-return-dialog.jpg)

**Profit and loss report**

![Profit and loss report](docs/screenshots/light-11-reports-pnl.jpg)

**Item-wise report**

![Item-wise report](docs/screenshots/light-12-reports-items.jpg)

**Khata report: aging of money owed**

![Khata report: aging of money owed](docs/screenshots/light-13-reports-khata.jpg)

**Cash register session**

![Cash register session](docs/screenshots/light-14-cash-register.jpg)

**Backup and restore**

![Backup and restore](docs/screenshots/light-15-backup-restore.jpg)

### Dark theme

**Dashboard (dark)**

![Dashboard (dark)](docs/screenshots/dark-01-dashboard.jpg)

**Products (dark)**

![Products (dark)](docs/screenshots/dark-02-products.jpg)

**Profit and loss (dark)**

![Profit and loss (dark)](docs/screenshots/dark-04-reports-pnl.jpg)

**Category-wise report (dark)**

![Category-wise report (dark)](docs/screenshots/dark-05-reports-category.jpg)

**Khata report (dark)**

![Khata report (dark)](docs/screenshots/dark-06-reports-khata.jpg)

**Cash register (dark)**

![Cash register (dark)](docs/screenshots/dark-07-cash-register.jpg)


## What it does

| Area | What you can do |
|---|---|
| **Billing** | Fast keyboard-driven checkout, barcode scan, discount in % or Rs, cash or khata, quick-cash buttons, thermal or A4 receipt |
| **Khata (credit)** | Customer ledgers, credit limits with manager-PIN override, aging report, WhatsApp reminders (click-to-chat) with an editable message |
| **Returns and void** | Partial return or full void with exact refund preview, return receipt, full audit trail |
| **Inventory** | Products with categories and images, batches, damaged goods, barcode labels, auto SKUs, low-stock view, archive and restore |
| **Purchases and suppliers** | Purchase invoices, supplier payables and payments, optional invoice capture with OCR |
| **Cash register** | Opening and closing sessions, cash in and out, refunds shown in the session |
| **Reports hub** | Profit and loss, daily sales, payment methods, item-wise, category-wise, stock, khata aging, CSV export |
| **Dashboard** | KPI cards and hand-drawn SVG charts, consistent with the reports |
| **Safety** | Daily automatic backups, one-click restore, manager PIN, audit log, guarded "clear test data" |
| **Licensing** | Offline activation with signed license keys |
| **Look and feel** | Collapsible sidebar, light, dark and system themes, fluid layout for small windows |

## Architecture

![Architecture diagram](docs/architecture.svg)

The screen only asks and displays. Rust owns every rule that touches money or permissions. More in [docs/architecture.md](docs/architecture.md).

## Tech stack

| Layer | Technology |
|---|---|
| Desktop shell | Tauri v2 |
| Backend | Rust, rusqlite (bundled SQLite), Argon2, Ed25519 (license signatures) |
| Frontend | React 19, TypeScript 5.8, Vite 7, Tailwind CSS 4, shadcn/ui on Radix |
| Charts | Hand-written SVG components (no chart library) |
| Printing | ESC/POS thermal printers and system printers |
| Tests | Rust unit tests, Node's built-in test runner for TypeScript |

## Engineering highlights

- **By the numbers (counted from the source):** 26 database migrations, 95 backend commands, about 23k lines of Rust in 42 files, about 36k lines of TypeScript in 162 files, 225 Rust test functions and 18 TypeScript tests.
- **Exact money.** All amounts are integer paisa. No floating point near money.
- **Append-only returns.** A sale is never edited. A return or void is a new linked record, and reports count it on the return date. See the [case study](docs/returns-void-and-restore-case-study.md).
- **Rules in the backend.** PIN checks, refund maths and report maths live in Rust, so a screen bug cannot bypass them.
- **Same maths for preview and save.** The refund shown in the dialog and the refund paid come from one function.
- **Safe restore.** Staged restore applied at startup, with an automatic safety copy, a log file and an on-screen result notice.
- **Guarded destructive actions.** Automatic backup first, typed confirmation phrase, login password when set.
- **Time-zone correct reports.** Date ranges use half-open UTC ranges built from the shop's fixed offset.
- **Indexed reports.** Dedicated migration for report queries.
- **Honest limits.** See below.

## Key business rules

Short version: money is integer paisa, sales are never edited, khata payments settle the oldest invoice first, records with history are archived and not deleted. Full list in [docs/business-rules.md](docs/business-rules.md). Security approach in [docs/security-model.md](docs/security-model.md).

## Project status

**In progress.** Built so far (tested by hand in the running app, except the newest item):

- [x] Billing, products, customers, suppliers, purchases
- [x] Khata ledger, aging report, WhatsApp reminders
- [x] Cash register and profit and loss
- [x] UI/UX overhaul (sidebar, light and dark themes)
- [x] Dashboard and 7-tab reports hub
- [x] Returns, void, archive, restore, safe delete
- [x] In-app backup and restore, guarded test-data purge
- [x] Manager PIN foundation with audit log (newest commit, 7 Dec 2026; hand testing in progress)

Next up:

- [ ] Enforce the manager PIN on returns, void, archive, delete and restore
- [ ] UI/UX comparison against leading POS software (shop header and logo layout)
- [ ] Top-bar global search and low-stock bell
- [ ] Cloud sync (an outbox table already exists)
- [ ] WhatsApp Business API messaging
- [ ] Multi-user cashier accounts

**Not built (yet):** online payment gateways, cloud sync, multi-user roles, backup encryption.

AI coding assistants were used in parts of development. Product decisions, design, review and testing in the running app are mine.

## For hiring managers

- Shows full-stack range: Rust backend, React frontend, SQLite schema design and migrations, desktop packaging, printing.
- Shows engineering habits: rules in one trusted place, integer money, audit trails, tests for the risky maths, failures made visible.
- One real module with tests is in [samples/](samples/). Happy to walk through the private code in an interview.

## For shop owners and buyers

RetailIt targets shops that need billing, stock and credit tracking that keeps working during internet outages. It is licensed as a one-time purchase. Interested in a demo or a custom version for your business? Get in touch below.

## Contact

**Ahmar Behroz**
- GitHub: [@ahmarbehroz30](https://github.com/ahmarbehroz30)
- Email: ahmarbehroz30@gmail.com
- LinkedIn: [ahmar-behroz30](https://www.linkedin.com/in/ahmar-behroz30/)

## License

Copyright (c) Ahmar Behroz. All rights reserved. This repository is for viewing only; the source code is not included. See [LICENSE](LICENSE).
