# Key business rules

These are the rules the backend enforces. They came from how small shops in Pakistan actually work.

## Money
- Currency is PKR. Every amount is stored as an integer number of paisa.
- A shop-wide fixed time-zone offset is used for "today" so reports match the shop's day, not UTC.

## Sales and khata (credit)
- Sales are paid in cash or on khata (credit).
- A khata sale adds to the customer's ledger. Each customer has a credit limit. Going over it needs the manager PIN.
- Khata sales count as revenue on the sale day. Khata payments are shown separately as money collected.
- Khata aging uses first-in-first-out allocation: a payment settles the oldest unpaid invoice first. Buckets are 0-30, 31-60, 61-90 and 90+ days.

## Returns and void
- A sale is never edited. A return is a separate record linked to the sale. A void is a full return.
- A refund on a khata sale first reduces the customer's balance, and only the rest is paid back in cash. A balance never goes negative.
- Cash refunds reduce the cash drawer. Items can go back to stock or not (tick box).
- Reports subtract returns on the day the return happened.
- The return dialog shows the exact refund before saving. The preview and the real save use the same calculation.

## Records
- A customer, supplier or product with history cannot be deleted, only archived. Archived records can be restored.
- Records with no history can be permanently deleted.

## Inventory
- Stock changes only through stock movements (sale, purchase, return, damage, manual batch). Product SKUs are generated in sequence.
- Purchases from suppliers feed supplier payables, with their own payment ledger.

## Cash register
- Cash sessions have an opening balance, cash movements and a close step. Refunds are shown in the session.

## Backups
- One automatic backup per day, last 14 kept, plus an optional second folder.
- Restore replaces all data and keeps the old database as a safety copy.
