## 1. Complete Item CRUD APIs

- [x] 1.1 Add PUT and DELETE handlers to `src/app/api/items/[id]/route.js` — update item fields, delete only if no InvoiceItem references, admin-only
- [x] 1.2 Add POST handler to `src/app/api/items/categories/route.js` — create category with duplicate name check, admin-only
- [x] 1.3 Add POST handler to `src/app/api/items/units/route.js` — create unit with name+shortName, duplicate check, admin-only

## 2. Invoice Single-Resource API

- [x] 2.1 Create `src/app/api/invoices/[id]/route.js` — GET (with nested items, client, payments, creator), PUT (update draft only, replace line items, recalc totals), DELETE (soft cancel, block if PAID)
- [x] 2.2 Add BDM scoping to GET — BDM can only view invoices they created

## 3. Shared Billing Components

- [x] 3.1 Create `src/components/billing/LineItemsEditor.js` — dynamic rows, item catalog search dropdown, HSN/unit/rate auto-fill, with/without tax toggle per row, tax calc using `src/lib/gst.js`, add/remove rows
- [x] 3.2 Create `src/components/billing/StatusBadge.js` — colored pill component for invoice status (DRAFT=gray, SENT=blue, PAID=green, OVERDUE=red, CANCELLED=slate)
- [x] 3.3 Create `src/components/billing/InvoiceSummaryCard.js` — summary card showing Total Amount, Received, Balance with icons
- [x] 3.4 Create `src/components/billing/PaymentModal.js` — modal form with party search, auto receipt number, date picker, payment type dropdown (Cash/UPI/Bank/Cheque), description, Cloudinary attachment upload, amount field, direction prop (IN/OUT)

## 4. Invoice Creation Form

- [x] 4.1 Create `src/app/(admin)/admin/billing/new/page.js` — full-page form: Credit/Cash toggle, party search (name/phone), auto-generated invoice number via `src/lib/invoiceNumber.js`, invoice date picker, state of supply dropdown, LineItemsEditor, round off checkbox, description/image fields, Save as Draft / Save & Send buttons
- [x] 4.2 Support `?type=ESTIMATE|PROFORMA` query param to set documentType and adjust labels
- [x] 4.3 Add validation — require party selection and at least one line item before submit

## 5. Invoice Detail Page

- [x] 5.1 Create `src/app/(admin)/admin/billing/[id]/page.js` — fetch invoice via GET `/api/invoices/[id]`, display header (number, date, StatusBadge, party), line items table, GST breakdown, totals, payment timeline
- [x] 5.2 Add contextual action buttons — Edit (draft only), Download PDF, Send Email, Record Payment (opens PaymentModal), Cancel
- [x] 5.3 Wire "Record Payment" to POST `/api/billing/[id]/payment` and refresh page

## 6. Sale Invoice List & Estimates Pages

- [x] 6.1 Update `src/app/(admin)/admin/billing/page.js` — add InvoiceSummaryCard (Total Sales, Received, Balance), improve table with StatusBadge, link rows to detail page
- [x] 6.2 Complete `src/app/(admin)/admin/billing/estimates/page.js` — summary card (Total Quotations, Converted, Open), date filter, table with reference no/party/amount/balance, "Add Estimate" button linking to `/billing/new?type=ESTIMATE`

## 7. Proforma Invoice Page

- [x] 7.1 Create `src/app/(admin)/admin/billing/proforma/page.js` — list page with SaleSubMenu, filter by documentType=PROFORMA, summary card, "Add Proforma" button, "Convert to Invoice" action per row using `/api/invoices/[id]/convert`

## 8. Payment Pages

- [x] 8.1 Create `src/app/(admin)/admin/billing/payment-in/page.js` — list payments with direction=IN, date/party filters, "Add Payment" button opening PaymentModal(direction=IN)
- [x] 8.2 Create `src/app/(admin)/admin/billing/payment-out/page.js` — same layout for direction=OUT

## 9. PDF Generation

- [x] 9.1 Install `@react-pdf/renderer` dependency
- [x] 9.2 Create `src/lib/invoiceTemplate.js` — React PDF component with Bizotic branding, invoice header, party details, line items table with HSN, GST breakdown, totals, payment status
- [x] 9.3 Create `src/lib/generatePdf.js` — render template to PDF buffer using `@react-pdf/renderer`
- [x] 9.4 Create `src/app/api/invoices/[id]/pdf/route.js` — GET endpoint that generates PDF and returns as downloadable response

## 10. Email Invoice

- [x] 10.1 Install `nodemailer` dependency
- [x] 10.2 Create `src/lib/mailer.js` — Nodemailer transporter configured from SMTP_HOST/PORT/USER/PASS/FROM env vars
- [x] 10.3 Create `src/app/api/invoices/[id]/send/route.js` — POST endpoint: generate PDF, email to client, update status to SENT, return success. Validate client has email, SMTP is configured

## 11. Expenses Module

- [x] 11.1 Create `src/app/(admin)/admin/expenses/page.js` — list all expenses, filter by category/date/user, totals summary card, "Add Expense" form/modal with category dropdown, amount, date, description, Cloudinary receipt upload
- [x] 11.2 Create `src/app/(bdm)/bdm/expenses/page.js` — same layout, scoped to own expenses

## 12. Billing Activity & Notifications

- [x] 12.1 Create `src/lib/billingActivity.js` — `logBillingActivity(action, details, userId)` utility that creates Activity records for billing events
- [x] 12.2 Wire billing activity calls into invoice and payment API routes (create, update, cancel, payment recorded)
- [x] 12.3 Add overdue invoice detection to existing cron — find SENT invoices past dueDate, update status to OVERDUE, create notifications for creator and admins

## 13. Billing Analytics & Dashboard

- [x] 13.1 Create `src/app/api/revenue/monthly/route.js` — return monthly totals (invoiced, paid, overdue) for current FY
- [x] 13.2 Create `src/app/api/revenue/by-client/route.js` — return per-client revenue (invoiced, paid, outstanding)
- [x] 13.3 Add billing stats cards to admin dashboard — Total Invoiced, Collected, Outstanding, Overdue
- [x] 13.4 Add billing stats cards to BDM dashboard — same metrics scoped to own invoices

## 14. BDM Billing Pages

- [x] 14.1 Create `src/app/(bdm)/bdm/billing/new/page.js` — reuse invoice form components, scope to BDM's clients
- [x] 14.2 Create `src/app/(bdm)/bdm/billing/[id]/page.js` — reuse invoice detail components
- [x] 14.3 Create `src/app/(bdm)/bdm/billing/estimates/page.js` — reuse estimates page, BDM-scoped
- [x] 14.4 Create `src/app/(bdm)/bdm/billing/proforma/page.js` — reuse proforma page, BDM-scoped
- [x] 14.5 Create `src/app/(bdm)/bdm/billing/payment-in/page.js` and `payment-out/page.js` — reuse payment pages, BDM-scoped
- [x] 14.6 Update BDM billing list page `src/app/(bdm)/bdm/billing/page.js` to use new Invoice model instead of legacy Billing model
