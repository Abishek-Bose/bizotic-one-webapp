# Phase 5 — Sale Invoice Pages

**Status:** NOT STARTED (~10% — shell pages only)
**Goal:** Vyapar-style sale section with sidebar sub-menu (Screenshots 5, 6, 7)

## Non-goals

- No Purchase Invoice pages (sale-side only)
- No multi-firm switching
- Delivery Challan and Sale Order are placeholder pages for now

## What exists

- `src/app/(admin)/admin/billing/page.js` — basic billing list page
- `src/app/(bdm)/bdm/billing/page.js` — basic BDM billing page

## Tasks

### 5.1 Create Sale sub-navigation component
- **Status:** TODO
- **Files:** `src/components/billing/SaleSubMenu.js`
- **Details:** Left sidebar sub-menu with links: Sale Invoices, Estimate/Quotation, Proforma Invoice, Payment-In, Sale Order, Delivery Challan, Sale Return/Credit Note. Active state highlighting. Used in billing layout for admin and BDM.

### 5.2 Redesign Sale Invoices list page
- **Status:** TODO
- **Files:** `src/app/(admin)/admin/billing/page.js`
- **Details:** Summary card: Total Sales Amount (Received, Balance). Filter bar: All Sale Invoices dropdown, date picker, All Firms. Table: Date, Invoice No, Party Name, Transaction type, Payment Type, Amount. Match Screenshot 5.

### 5.3 Create Estimate/Quotation page
- **Status:** TODO
- **Files:** `src/app/(admin)/admin/billing/estimates/page.js`
- **Details:** Summary card: Total Quotations (% vs last month), Converted amount, Open amount. Filter: This Month/date range. Table: Date, Reference No, Party Name, Amount, Balance. Match Screenshot 6.

### 5.4 Create Sale Invoice form
- **Status:** TODO
- **Files:** `src/app/(admin)/admin/billing/new/page.js`
- **Details:** Full-page form: Credit/Cash toggle. Left section: Search party by Name/Phone, auto-fill phone. Right section: Invoice Number (prefix + auto), Invoice Date picker, State of Supply dropdown. Line items table: #, ITEM (searchable from catalog), HSN CODE (auto-fill), QTY, UNIT dropdown, PRICE/UNIT (With/Without Tax toggle), Tax %. ADD ROW button. TOTAL row. Round Off checkbox. ADD DESCRIPTION, ADD IMAGE. Save as Draft / Save & Send. Match Screenshot 7.

### 5.5 Create Invoice detail page
- **Status:** TODO
- **Files:** `src/app/(admin)/admin/billing/[id]/page.js`
- **Details:** Invoice header info, line items table (read-only), GST breakdown, Payments timeline, Outstanding balance. Action buttons: Download PDF, Send Email, Record Payment, Cancel Invoice.

### 5.6 Create shared billing components
- **Status:** TODO
- **Files:** `src/components/billing/LineItemsEditor.js`, `src/components/billing/StatusBadge.js`, `src/components/billing/InvoiceSummaryCard.js`
- **Details:** LineItemsEditor: dynamic rows with item search, HSN auto-fill, unit dropdown, tax calc. StatusBadge: colored pills (Draft=gray, Sent=blue, Paid=green, Overdue=red, Cancelled=slate). InvoiceSummaryCard: Total/Received/Balance display.

### 5.7 Replicate all for BDM
- **Status:** TODO
- **Files:** `src/app/(bdm)/bdm/billing/page.js`, `src/app/(bdm)/bdm/billing/estimates/page.js`, `src/app/(bdm)/bdm/billing/new/page.js`, `src/app/(bdm)/bdm/billing/[id]/page.js`
- **Details:** Same layouts as admin, scoped to BDM's own clients and invoices.
