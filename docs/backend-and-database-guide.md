# SpareSell Backend & Supabase Database Architecture Guide

## 1. Supabase PostgreSQL Connection Status: 100% LIVE & VERIFIED

The project is connected to your cloud Supabase PostgreSQL instance:
- **Project Ref:** `ywtqwawgffvnjjlzfpzn`
- **Region:** `aws-0-ap-south-1` (Mumbai / South Asia)
- **Shared Transaction Pooler (Port 6543):** Active (`DATABASE_URL`)
- **Direct Session Pooler (Port 5432):** Active (`DIRECT_URL`)
- **Prisma Client (v6.19.3):** Generated and linked across all apps via `@sparesell/database`

---

## 2. Deployed Database Tables & Schema

All 19 relational tables and enums have been pushed and synced to PostgreSQL:

| Model / Table | Purpose | Initial Seed Data |
|---|---|---|
| `SuperAdminUser` | Staff accounts & RBAC authentication | 4 staff accounts seeded |
| `StaffSession` | Secure cookie-based staff sessions | Ready for login |
| `SuperAdminAuditLog` | Audit logging with actor & IP tracking | Ready for operations |
| `PartnerShop` | Registered auto parts shops across Sri Lanka | 3 shops seeded (Colombo, Jaffna, Kandy) |
| `ShopUser` | Shop owners and billing cashiers | Ready for POS users |
| `ShopCustomer` | Customer CRM & vehicle profiles | Ready for checkout |
| `MasterCatalogProduct` | Central curated parts catalog | 3 OEM/OES parts seeded |
| `ShopPartOffer` | Price, stock & delivery time per shop | 3 active offers seeded |
| `RawCurationFeedItem` | Automated feeds pending curation | Staging ready |
| `MarginAlert` | Alerts when margins deviate from policy | Real-time monitoring |
| `MasterCustomerOrder` | Top-level customer purchase order | Ready for marketplace orders |
| `AdminSubOrder` | Split sub-orders routed to specific partner shops | Auto-routing enabled |
| `SubOrderItem` | Individual line items per sub-order | Ready for fulfillment |
| `BankSlipRecord` | Manual bank transfer slip verification | Admin audit workflow |
| `CentralWarehouseItem` | Inventory in Colombo central hub | 2 items stocked |
| `WarehouseStockAdjustment` | Inward/Outward stock audit log | Audit trail ready |
| `WarehouseDispatchBatch` | Courier dispatch consolidation | Ready for delivery batches |
| `PartnerShopSettlement` | Weekly shop payouts & commission ledger | Finance tab ready |
| `PosInvoice` | Walk-in counter POS billings | POS counter ready |

---

## 3. How to View Your Data in Supabase

1. Open your Supabase Dashboard: [https://supabase.com/dashboard/project/ywtqwawgffvnjjlzfpzn](https://supabase.com/dashboard/project/ywtqwawgffvnjjlzfpzn)
2. Click **Table Editor** on the left navigation sidebar.
3. You will see all `PartnerShop`, `MasterCatalogProduct`, `SuperAdminUser`, and `CentralWarehouseItem` records already populated.

Alternatively, to inspect and edit records via a local visual GUI:
```bash
npx prisma studio --schema=packages/database/prisma/schema.prisma
```
This opens [http://localhost:5555](http://localhost:5555) in your browser.

---

## 4. Remaining Backend & External Services Checklist

To take SpareSell from staging to complete end-to-end production, the following 4 external services need credentials:

### 1. SMS Gateway (Customer OTP & Shop Dispatch Alerts)
- **Recommended Provider:** Notify.lk / Mobitel m-Space / Dialog BizConnect / Twilio
- **Pending Tasks:**
  - Phone number OTP verification during checkout.
  - SMS alert to partner shops when an order is routed to them ("New order #ORD-101 received, please pack").
  - SMS tracking link to customer upon courier pickup.

### 2. Cloud Media Storage (Cloudinary OR Supabase Storage)
- **Recommended Provider:** Supabase Storage (already built into your project) or Cloudinary.
- **Pending Tasks:**
  - Create Supabase storage bucket `bank-slips` (for payment receipts).
  - Create Supabase storage bucket `product-images` (for catalog images).
  - Enable secure image upload presigned URLs.

### 3. Transactional Email Service (Resend / AWS SES)
- **Recommended Provider:** Resend (`resend.com`)
- **Pending Tasks:**
  - Send PDF invoice and order confirmation upon order placement.
  - Send bank slip approval/rejection notification emails.
  - Send weekly settlement statements to partner shop owners.

### 4. Payment Gateway (Online Debit/Credit Cards)
- **Recommended Provider:** PayHere Sri Lanka / Direct Bank Wire (BOC, Commercial Bank)
- **Pending Tasks:**
  - PayHere IPN (Instant Payment Notification) webhook listener.
  - Auto-updating `MasterCustomerOrder.paymentStatus` from `PENDING` to `PAID`.
