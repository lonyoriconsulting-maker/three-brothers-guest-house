# Three Brothers Guest House & Cold Drinks — Mazimbu, Morogoro

An offline-first, installable Progressive Web App (PWA) engineered by **Lonyori Ole-Meiludie** (Principal Architect, **LERO Systems / Consulting**, Arusha, Tanzania) for **Three Brothers Guest House** in **Mazimbu, Morogoro (close to Ipo Ipo)**.

## Key Capabilities & Security Controls
- **11 Pre-Configured Rooms & Multi-Night Check-In:** Standard Rooms (`2, 3, 5, 7, 22, 23` at `TZS 15,000/night`) and Deluxe Rooms (`4, 6, 8, 9, 21` at `TZS 20,000/night`) with double-booking prevention and automatic revenue logging.
- **Alcohol-Free Cold Drinks & Supplies:** Instant bottle sales with automatic inventory deduction, low-stock alerts, and WhatsApp supplier restock lists.
- **Proprietor PIN Governance & Audit Log:** Front-desk staff can record check-ins, sales, and expenses; Proprietor PIN (`2026` default) protects Lipa Namba configuration, savings targets, monthly staff payroll (with duplicate-run protection), and full JSON backups.
- **Offline PWA & XSS Hardening:** Cache-first Service Worker (`sw.js`), strict `Content-Security-Policy` header, and HTML-escaped rendering (`logic.js`).

## Verification & License
Run `node --test` to execute the automated business-logic and security test suite. See [LICENSE](LICENSE) for proprietary software & client data ownership terms.
