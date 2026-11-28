# SpareSell Super Admin: UI Streamlining & Operational Improvements Task List

Legend: `[ ]` pending · `[/]` in progress · `[x]` done

---

## P1 — Clutter & Jargon Removal (Immediate UI Cleanup)
- [x] **Remove Dead Route `/settings`**: Deleted `/settings` link in `admin-shell.tsx` (removes 404 navigation error)
- [x] **Remove Empty Stubs**: Cleaned up empty `.gitkeep` route stubs `compatibility` and `support` in `app/(console)`
- [x] **Simplify Jargon & Headings**:
  - [x] Replaced "Sovereign Retail Matrix" with "Retail Pricing Table" in `/pricing-discounts`
  - [x] Replaced "Racing Red Margin Watchdog" with "Margin Protection Alerts" in `/pricing-discounts`
  - [x] Replaced "Executive Console Overview" with "Platform Overview" in `/overview`
  - [x] Replaced "High-Risk Bank Transfer Verification" with "Bank Slip Verification" in `/payments`
  - [x] Replaced "Cart Decomposition Engine & Multi-Merchant Splitting" with "Customer Orders & Shop Fulfillment" in `/orders`
  - [x] Replaced "Immutable Cryptographic Audit Trail" with "System Audit Trail" in `/audit-logs`
  - [x] Replaced "Platform Director" role badge with "Super Admin"
- [x] **Eliminate Distracting Visual Noise**:
  - [x] Removed fake pulsing "SYNCHRONIZED" green badge on `/overview`; replaced with live telemetry timestamp
  - [x] Removed pulsing flame `<Flame />` animations on `/pricing-discounts`
  - [x] Relocated "Simulate Restock Hike" developer trigger out of main operational pricing header into developer drawer/tool
- [x] **Enforce Brand Color Discipline**:
  - [x] Converted primary buttons (`New Master Listing`, active tabs) from `bg-racingRed` to `#08264B` Deep Navy
  - [x] Reserved Racing Red (`#EF1717`) strictly for critical margin losses (<0%), duplicate slip fraud alerts, and order rejections

---

## P2 — Live Data Wiring & Functional Integrity (Fixing Mock/Fake Controls)
- [x] **Backend Overview Summary Endpoint**:
  - [x] Created `GET /api/v1/overview/summary` aggregating real counts from stores: total GMV, pending slips, active breaches, dispatch count, warehouse stock valuation, and pending payouts
- [x] **Wire Overview KPI Cards to Live Data**:
  - [x] Replaced hardcoded numbers (Rs. 4.89M, 2, 3, 14, Rs. 1.41M, Rs. 384K) with real aggregated metrics
- [x] **Wire Overview Watchdog & Slips Tables**:
  - [x] Replaced hardcoded JSX preview rows with dynamic data from `marginService.getAlerts()` and `orderPaymentStore.getAllSlips()`
- [x] **Wire Overview Refresh Button**:
  - [x] Replaced 600ms `setTimeout` with actual API re-fetch and display last synced timestamp
- [x] **Dynamic Sidebar Badges**:
  - [x] Replaced static `'2 Alerts'`, `'3 Pending'`, `'18 Active'` in `admin-shell.tsx` with dynamic badge counters
- [x] **Wire Shop Feed Dismissal**:
  - [x] Added explicit "Dismiss / Ignore" button on raw partner shop feed items in `/catalog` calling `POST /api/v1/catalog/curation-feed`

---

## P3 — Validations & Security Guardrails
- [x] **Catalog & Pricing Form Validations**:
  - [x] Disallow negative or zero prices (`salePriceLkr <= 0`)
  - [x] Disallow decimals (enforce integer Sri Lankan Rupees)
  - [x] Disallow `salePriceLkr > regularPriceLkr` without validation
  - [x] Add prominent in-modal warning banner when `salePriceLkr < primaryShopBasePriceLkr`
  - [x] Enforce discount caps: fixed discount <= salePrice, percentage discount <= 80%
- [x] **Warehouse Form Validations**:
  - [x] Prevent stock adjustments from reducing stock below zero (`onHandQty + delta >= 0`)
  - [x] Validate 5-tier bin location regex format on bin reassignment: `WH-[A-Z]-[0-9]{2}-R[0-9]{2}-S[0-9]-B[0-9]{2}`
  - [x] Require minimum reason validation for adjustments
- [x] **Payment Verification Validations**:
  - [x] Require minimum 15 characters of notes when rejecting a bank slip under reason `OTHER`
- [x] **Courier Manifest Batching**:
  - [x] Dynamically list only sub-orders in `READY_FOR_COURIER` status (replace hardcoded IDs)

---

## P4 — Usability, Keyboard Shortcuts & Export Capabilities
- [x] **Table Pagination**:
  - [x] Added pagination (10 / 15 rows per page) to Catalog, Pricing, Orders, Warehouse, and Audit Logs
- [x] **Modal Keyboard & Backdrop Handlers**:
  - [x] Added `Escape` key close listener and click-outside backdrop handlers to all modals and slide-over drawers
- [x] **In-App Confirmation Dialogs**:
  - [x] Replaced browser `window.confirm()` in `/shops` payout execution with accessible in-app confirmation modal
  - [x] Added clear state alerts when altering listings or disallowing negative margins
- [x] **One-Click Communication**:
  - [x] Added direct `tel:+94...` and WhatsApp links on customer telephone numbers for rapid verification
- [x] **Printable Dispatch Pick Lists**:
  - [x] Added printable warehouse dispatch pick list / packing slip format (`window.print()`) for consolidated courier orders
- [x] **CSV Exports**:
  - [x] Added CSV export for settlements and system audit logs
