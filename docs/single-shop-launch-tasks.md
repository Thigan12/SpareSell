# SpareSell single-shop launch checklist

Launch with one shop and its own parts. Use Marketplace for customers, Shop POS for sales and inventory, and Super Admin for catalog, payments, and dispatch. Add more shops after this workflow works end to end.

Checked items are implemented in the repository. The end-to-end checks below still need to pass before launch.

## P0 — One stock balance for POS and online sales

- [x] Marketplace checkout reserves available stock in Supabase when it creates an order.
- [x] Shop POS has counter billing, stock management, and a queue for approved online orders.
- [ ] Choose the launch shop. Confirm its opening quantities, rack locations, local SKUs, and barcodes against a physical count.
- [ ] Link each shop SKU to the exact catalog product and its sellable unit. Review unmatched and duplicate entries before importing.
- [x] POS stock screens and counter checkout use the same Supabase quantities as Marketplace for catalog offers assigned to the shop.
- [x] Completed counter sales save the invoice and deduct stock in one transaction. Parked bills leave stock unchanged.
- [x] Online checkout reserves units immediately. Approval, packing, and handover leave available stock unchanged.
- [x] Rejecting a pending bank slip or cancelling unconfirmed COD releases the reservation once. Restoring stock during a POS void requires explicit confirmation.
- [ ] Define when a pending reservation expires and run automatic expiry. Add inspection and restocking for online customer returns and a policy for cancellation after payment approval.
- [x] POS receiving, stock adjustments, and inspected stock restoration during a void update the shared balance for linked offers.
- [x] POS checkout retry keys persist in Supabase. Repeated void and pending COD cancellation requests cannot restore stock twice.
- [x] Persist POS invoices, customers, suppliers, arrivals, parked bills, and stock adjustments in Supabase.
- [ ] Set a counter selling price and confirm the barcode for each catalog offer before selling it at the counter. Match existing physical stock and resolve any standalone POS items before publishing them online.

## P0 — Catalog and vehicle fitment

- [x] Marketplace reads published products and shop offers from Supabase. Super Admin can edit and publish catalog products.
- [ ] Build the first catalog from the launch shop's real parts. Start with spark plugs, then add brake pads and batteries when the opening inventory is ready.
- [x] Reject duplicate catalog products with the same brand and normalized manufacturer part number. Keep different exact part numbers separate.
- [ ] Add explicit replacement and approved-interchange relationships. Keep OE search references separate from approvals.
- [x] Add required specification templates for spark plugs, brake pads, and batteries. Require completed fields when publishing a product that uses one of those templates.
- [x] Record fitment rules separately from legacy vehicle tags using engine code, year range, optional chassis model code, outcome, and a staff-only source.
- [x] Capture pack quantity and warranty and show them alongside the condition and specifications on Marketplace.
- [ ] Add and verify photos of the actual parts and markings. Carry packaging information through POS receipts and packing slips.
- [x] Send new POS parts with a manufacturer part number to the live curation queue. Let Admin create or link an exact product while preserving the original POS SKU, quantity, and counter price.
- [ ] Capture photos and evidence for unmatched POS stock and reconcile duplicate intake against existing shop offers before publishing it.
- [x] Show confirmed, unconfirmed, or excluded fitment for the selected vehicle. Compare confirmed products on the vehicle checker and block recorded exclusions at checkout.
- [x] Normalize spaces and hyphens in OE, manufacturer part number, and SKU search. Rank exact part numbers first in the default sort.
- [ ] Give customers and shops a dedicated disputed-fitment report and let Admin review and suspend disputed matches.
- [x] Verify the fitment matcher and POS-to-catalog flow in a rollback-only Supabase check.

## P1 — Marketplace and customer support

- [x] Customer registration, sign-in, cart, checkout, order tracking, and support ticket submission have working paths in the repository.
- [ ] Connect transactional email and finish email verification, forgot password, password reset, order confirmations, and payment and delivery updates.
- [x] Link new signed-in orders to customer accounts across devices. Let guests recover their orders with the private tracking key.
- [x] Recheck stock, unit prices, quantity, and selected vehicle at checkout. Give buyers an explicit review before applying price, quantity, or availability changes.
- [ ] Publish delivery estimates per supported district and confirm that shipping quotes match the final delivered price.
- [ ] Finish COD cancellation and expiry. If bank transfer is enabled, configure the verified receiving account and provide rejection reasons and a secure slip replacement flow.
- [x] Accept customer cancellation, return, exchange, and refund requests from an order or item, with a case number and private status lookup.
- [ ] Replace demo content in customer navigation and test the full purchase flow on mobile.

- [ ] Verify the email sending domain and monitor failed deliveries. Add change password, contact settings, and saved addresses.
- [x] Show quantity limits, unavailable offers, and price or stock changes before the buyer accepts the adjustment.
- [ ] Show supported districts, delivery fees, dates, and parcel splits before payment. Show the next step for each parcel in tracking.
- [x] Show customer-visible case numbers, status, and replies. Let customers reply with their private case key.
- [ ] Send support email notifications, replace remaining demo shop and fitment data, and publish reviewed warranty and returns terms.
- [x] Remove the Design System link from customer navigation.

## P1 — Shop POS operations

- [x] POS includes parked bills, invoices, invoice voids, stock arrivals, and a daily sales report.
- [ ] Let the shop owner invite and deactivate cashiers and manage approval access. Test scanner input, receipt printing, and daily cash reconciliation.
- [x] Add item-level POS returns, a refund preview, and net refund reporting. Record refund amounts separately from inspected stock restoration.
- [ ] Add a linked exchange workflow and connect refund execution to a payment provider if needed.
- [x] Show brand, part number, pack size, and rack on POS order details and picking slips.
- [ ] Require approval and customer consent for a substitute.
- [ ] Let owners reset cashier access, rotate approval PINs, and review staff actions for sales, discounts, adjustments, and voids.
- [ ] Verify discounts, cash change, card and transfer references, receipt reprints, and recovery after connection drops. Confirm invoice deduplication survives restarts.
- [ ] Add supplier purchase orders or receiving references, partial deliveries, cycle counts, discrepancy approvals, and duplicate SKU resolution during import.
- [x] Let Shop POS escalate missing stock, damage, wrong parts, and courier issues. Show assigned-shop case status and Admin replies.
- [ ] Add automatic new-order alerts and verify the packing deadlines and courier handover process.
- [ ] Record customer credit repayments and outstanding balances. Reconcile opening cash, sales, refunds, and closing cash against the Z-report.
- [ ] If the launch shop is an external partner, show fulfilled orders, deductions, expected payouts, payment references, and a way to raise discrepancies.

## P1 — Super Admin operations

- [x] Admin can review bank slips and COD orders, assign eligible orders to dispatch batches, and open printable manifests.
- [ ] Add staff invitations, password resets, role changes, suspension, and session revocation. Add stronger sign-in protection for finance and administrator accounts.
- [ ] Add catalog import previews, secure image uploads, fitment editing, duplicate resolution, and a publish checklist for missing photos, prices, or offers.
- [ ] Finish review for unclear slips, duplicate references, slip replacements, cancelled COD orders, expired reservations, and manual bank reconciliation.
- [ ] Track courier updates, partial shipments, failed attempts, damaged parcels, and returns to sender. Reconcile each exception against the manifest.
- [x] Assign cases, reply to customers or shops, update case status, and audit staff actions.
- [ ] Add the online return inspection, refund approval, inventory restoration, and payout adjustment workflow.
- [ ] Verify payout calculations, bank export compatibility, confirmation references, and downloadable statements for the launch shop if it is an external partner.
- [ ] Trace sensitive actions to staff members and reconcile dashboard totals with the underlying payment, fulfillment, stock, and payout records.
- [x] Add an Admin case queue for missing stock, wrong parts, delivery issues, and customer return requests.
- [ ] Connect Admin curation and margin alerts to the launch shop's live stock and cost changes.
- [ ] If the launch shop is an external partner, reconcile its payouts against delivered orders, deductions, returns, and recorded bank references.

## Shared launch preparation

- [ ] Separate staging and production databases, secrets, and notification settings. Test migrations and backup restoration in staging.
- [ ] Test access boundaries for customer orders, shop stock, invoices and payouts, and private bank slips. Repeat cross-shop access tests before adding a second shop.
- [ ] Monitor failed payments, notifications, and order updates. Keep credentials and private customer details out of logs.

## Launch checks

- [ ] Start with five units. Sell one at the counter and reserve two online. Both sites show two available. Dispatch the online order and confirm availability stays at two.
- [ ] Cancel an order holding two units. Confirm those units become available again exactly once. Repeat the cancellation request to check that it does not add extra stock.
- [ ] With one unit left, attempt an online checkout and a POS sale at the same time. Only one can claim the unit, and the quantity never goes below zero.
- [x] A rollback-only Supabase check covered counter sale, checkout retry, online reservation, POS rejection when stock was reserved, COD cancellation and retry, and POS void.
- [ ] Restart the apps and verify that the stock, invoices, and orders still agree.
- [ ] Test one product that fits multiple vehicles and two different products that fit the same vehicle. Verify that both search and POS identify the exact part.
- [ ] Run a full customer order from registration and password reset through fitment search, cart, checkout, approval, packing, dispatch, tracking, and a return. Reconcile the payout where applicable. Verify the customer status, stock, and refund records at each step.
- [ ] Verify that cashiers, customers, and Admin staff can only access the records and actions their roles permit.

## Future

### Storefront improvements from the competitor review

The launch tasks above cover the essentials. Use these follow-ups to refine the one-shop experience after launch.

- [ ] Offer two clear entry points on mobile, **Shop by vehicle** and **Search by part number**. Show exact matches first and label approved alternatives and reference-only matches separately. Let buyers privately share an old part number or photo if they find no match. [RockAuto part-finding guide](https://www2.rockauto.com/help/?page=1)
- [ ] Show fitment for the exact product and selected vehicle on product cards, product pages, and the cart. Include any engine, chassis, or production-date restriction. Recheck when the buyer changes vehicles. Connect any fitment promise to a clear wrong-part return process. [eBay Guaranteed Fit](https://pages.ebay.com/motors/ebay-guaranteed-fit/)
- [ ] Make category-specific measurements and specifications filterable. Compare confirmed options by exact part number, material, condition, warranty, pack quantity, and total price. Add close-up photos of markings and connectors. [RockAuto guide to choosing parts](https://www.rockauto.com/help/?page=2)
- [ ] Refine district-based delivery estimates and show the full delivered price and COD eligibility earlier. If the shop can handle pickup, add shop hours and a **Ready for pickup** status.
- [ ] Add **Get help with this item** to order history for wrong parts, fitment issues, damage, and warranty claims. Show what evidence to provide, who acts next, and the case status. Link fitment-related cases to the original catalog record so staff can correct it. [AUTODOC returns portal](https://www.autodoc.co.uk/returns)
- [ ] Offer a few verified service kits using parts the shop stocks. List exactly what comes in each kit and calculate availability from the individual components. [FCP Euro service kits](https://www.fcpeuro.com/blog/what-are-fcp-euro-service-kits-and-why-do-they-matter)
- [ ] Test both spark plug buying paths on mobile. Find compatible options by vehicle, then repeat by typing an old part number with and without hyphens. Sell one of those plugs at the counter and verify the storefront stock updates.

### Accounts, payments, and expansion

- [ ] Sync My Garage and wishlists across devices. Add opt-in stock alerts and reminders.
- [ ] Add verified reviews and improve side-by-side comparisons and photos for similar-looking parts.
- [ ] Add optional card payments with failed-payment recovery, reconciliation, and refunds.
- [ ] Add the AI shopping assistant after fitment, stock, and pricing are reliable. Let it ask follow-up questions, compare delivered prices, and prepare a cart using customer-facing data. Keep purchase approval in checkout.
- [ ] Build a merchant onboarding queue before expanding beyond the launch shop. Review documents, request changes, approve or reject applicants, and provision approved shops and owners.
- [ ] Add more shops after the first shop can receive, sell, fulfill, return, and reconcile stock successfully. Reuse the same catalog and give each new shop its own local SKUs and stock balances.

## Plans

### Subscription packages

- [ ] Define **Normal** with one shop, a configurable number of staff seats, and four standard roles: Shop Owner / Admin, Cashier, Stock Manager, and Auditor.
- [ ] Pilot with five seats as an example: one owner, two cashiers, one stock manager, and one auditor. Allow additional seats without changing role permissions. Offer custom roles when a shop needs different duties within the same seat count.
- [ ] Define upgrades for extra seats, custom roles, and other paid features. Add branch limits when multi-branch support is ready.
- [ ] Let Super Admin create a custom plan for an individual shop with an agreed monthly price, seat limit, enabled features, and effective date. Record who approved the change and why.
- [ ] Let Shop Admin see its plan, seats used, renewal date, and upgrade requests. Let Super Admin approve, reject, or schedule changes.
- [ ] Give Super Admin a per-shop plan page showing the monthly price, seat usage, renewal date, and enabled features. Use manual approvals and effective dates during the pilot.
- [ ] Define trial, active, overdue, and suspended behavior. Preserve shop records through a downgrade. Flag excess seats and give the owner a way to resolve them.
- [ ] Define a grace period for overdue payments. Notify the owner when restrictions begin and what changes. If new sales are restricted, preserve access to historical invoices and exports.

### Shop POS staff and permissions

- [ ] Add a **Staff & permissions** screen for Shop Owners and authorized Shop Admins. Show staff name, role, invitation status, and active or inactive status.
- [ ] Provide staff actions for **Invite**, **Resend invite**, **Change role**, **Reset password**, **Activate**, **Deactivate**, and **Review activity**. Deactivation frees the seat and revokes active sessions. Keep invoices and activity linked to the original staff member.
- [ ] For cashier accounts, allow only the Shop Owner or an authorized Shop Admin to initiate account recovery. Send a single-use, expiring reset link so the cashier sets the new password privately. Revoke existing sessions after reset. Keep owner recovery on a separate verified path.
- [ ] Let authorized managers assign or remove a role and review the resulting permissions before saving. Require an explicit action to deactivate access. Prevent removing or deactivating the last active owner.
- [ ] Add a separate ownership-transfer action. Confirm the incoming owner has accepted and is active before removing the outgoing owner's access.
- [ ] Limit admins to granting permissions they hold and the shop plan allows. Keep platform administration separate from shop permissions. On plans that allow custom roles, let authorized shop admins add or remove individual permissions and see which staff will be affected before changing a shared role.
- [ ] Set standard defaults. Cashier can bill and print receipts. Stock Manager can receive, count, and adjust stock with a reason. Auditor can view permitted records without editing. Shop Owner / Admin can manage the shop and approve sensitive actions within their assigned permissions.
- [ ] Define individual permissions for refunds, voids, exceptional discounts, stock adjustments, access to costs, exports, and staff management. Show when owner approval is required. Audit invitations, password resets, role changes, and activation changes without recording passwords or reset tokens.
- [ ] Let a cashier request approval for an individual refund, void, or large discount. Show the approving owner the invoice, amount, and reason. Scope approval to that exact transaction and consume it once. Keep the cashier's normal role permissions and record who requested and approved the action.

### Implementation order

- [ ] **1. Model shops and access.** Use one Supabase database with separate shop membership, roles, permissions, role assignments, and audit records. Scope stock, invoices, orders, and staff actions to the shop. Base a seat on an active membership and define how pending invitations count.
- [ ] **2. Enforce access on the server.** Check active shop membership, permission, and plan entitlement for every protected action. Recheck access on role changes, revocation, and plan updates. Enforce seat limits when inviting or activating staff, including concurrent requests.
- [ ] **3. Pilot in one shop.** Add the four built-in roles, staff management, and manual plan assignment in Super Admin. Verify every permitted and denied action, including an auditor attempting an edit and a deactivated cashier using an existing session.
- [ ] After the pilot's staff and plan screens work, implement cashier exception approvals before custom roles. Verify approvals cannot be reused or applied to a different invoice or amount.
- [ ] **4. Add commercial controls.** Add upgrade requests, extra seats, custom plans and roles, and scheduled downgrades. Test that a shop cannot grant an unavailable feature or access another shop's data through the API.
- [ ] **5. Automate monthly billing.** Connect payments, invoices, renewals, failed-payment handling, and reconciliation after the manual plan workflow passes the pilot.

## Recommended build order

Shared inventory and durable POS records → account recovery and email → payment and fulfillment exceptions → returns, support, and settlements → AI shopping assistant.
