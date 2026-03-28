## Context

Bizotic CRM has a partially built Vyapar-style billing module. The Prisma schema is complete with all models (Invoice, InvoiceItem, Item, Payment, Expense, RecurringInvoice, enhanced Client). Backend APIs exist for listing/creating invoices and items, but single-resource CRUD (GET/PUT/DELETE by ID) is missing for invoices. The UI has a billing list page with SaleSubMenu and an estimates stub, but no invoice creation form, detail page, payment pages, or expenses pages. BDM billing still uses the legacy Billing model instead of the new Invoice model.

The goal is to complete all remaining UI pages and API gaps to make the billing module fully functional for daily business use.

## Goals / Non-Goals

**Goals:**
- Complete all CRUD API gaps (invoices, items, categories, units)
- Build Vyapar-style invoice creation form with dynamic line items, GST calculation, party search
- Build invoice detail page with payment timeline and action buttons
- Add payment-in/payment-out recording with modal form
- Generate professional PDF invoices server-side
- Enable email delivery of invoices
- Add expense tracking for admin and BDM
- Wire billing events into activity log and notification system
- Add billing stats to dashboards
- Mirror all admin billing pages for BDM (scoped to own clients)

**Non-Goals:**
- Purchase-side invoices or purchase orders
- Multi-currency, e-way bills, GST return filing
- Custom invoice template editor
- Inventory management beyond stock qty
- Real-time collaborative editing of invoices

## Decisions

### 1. PDF generation: `@react-pdf/renderer` over Puppeteer
- **Choice**: Use `@react-pdf/renderer` to generate PDFs from React components
- **Why**: Puppeteer requires a full Chromium binary (~300MB), problematic for deployment. `@react-pdf/renderer` is lightweight, runs in Node.js, and aligns with the React stack
- **Alternative considered**: `jspdf` (already in project for CSV/PDF export) — but it's client-side only and hard to produce professional layouts with

### 2. Reuse invoice form across document types
- **Choice**: Single `InvoiceForm` component with a `documentType` prop (SALE_INVOICE, ESTIMATE, PROFORMA)
- **Why**: All document types share the same structure (party, line items, totals). Separate forms would be 90% duplicate code
- **Alternative considered**: Separate forms per type — rejected due to maintenance burden

### 3. Line items editor as a standalone component
- **Choice**: `LineItemsEditor.js` as a reusable client component with item search, HSN auto-fill, unit dropdown, tax calc per row
- **Why**: Used in invoice creation, invoice editing, and potentially purchase orders later. Keeps the form page focused on layout
- **Alternative considered**: Inline in the form — rejected for reusability

### 4. PaymentModal as a shared component
- **Choice**: Single `PaymentModal.js` used from invoice detail page, payment-in page, and payment-out page with a `direction` prop (IN/OUT)
- **Why**: Payment-in and payment-out forms are identical except for direction. Avoids duplication
- **Alternative considered**: Separate components — rejected

### 5. Email via Nodemailer with SMTP
- **Choice**: Use Nodemailer with environment-configured SMTP credentials
- **Why**: Simple, no vendor lock-in, works with any SMTP provider (Gmail, SendGrid, etc.)
- **Alternative considered**: Resend, SendGrid API — adds dependency on specific vendor

### 6. BDM pages reuse admin components
- **Choice**: BDM billing pages import the same components as admin, but pass a `scope="bdm"` prop that filters data to the BDM's own clients
- **Why**: Prevents duplicating ~10 pages. The only difference is data scoping, which is enforced at the API level anyway
- **Alternative considered**: Copy-paste pages for BDM — rejected for maintainability

### 7. Activity logging via a utility function
- **Choice**: `logBillingActivity(action, details, userId)` utility that creates Activity records
- **Why**: Centralizes logging logic, called from API routes after mutations. Consistent with existing Activity model usage
- **Alternative considered**: Prisma middleware — too broad, would log reads too

## Risks / Trade-offs

- **[PDF rendering quality]** → `@react-pdf/renderer` may not match pixel-perfect HTML rendering. Mitigation: Design a clean template upfront, test with real data early
- **[SQLite concurrent writes]** → High billing activity could hit SQLite write locks. Mitigation: Acceptable for current scale; migrate to PostgreSQL if needed later
- **[Email deliverability]** → SMTP emails may land in spam. Mitigation: Configure SPF/DKIM for the sending domain; this is a deployment concern, not a code concern
- **[Component complexity]** → LineItemsEditor with search, auto-fill, and tax calc is the most complex component. Mitigation: Build incrementally, test each feature in isolation
