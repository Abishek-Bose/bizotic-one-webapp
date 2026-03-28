## Why

The Bizotic CRM billing module is partially built (schema done, items ~80%, clients ~90%, APIs ~60%) but missing the core user-facing pages that make it usable. Users cannot create invoices via a form, view invoice details, record payments, generate PDFs, or manage expenses. The Vyapar-style UI (master-detail layouts, sale sub-menu with 7 document types, GST-aware line items) was planned but only the list pages and estimates stub exist. Without completing these, the billing module is non-functional for daily business use.

## What Changes

- **Complete item CRUD APIs** — add PUT/DELETE for items, POST for categories and units
- **Invoice single-resource API** — GET/PUT/DELETE for `/api/invoices/[id]`
- **Create Sale Invoice form** — full-page form with Credit/Cash toggle, party search, auto-generated invoice number, dynamic line items (item search, HSN auto-fill, unit, tax calc), round off, description/image
- **Invoice detail page** — read-only view with GST breakdown, payment timeline, actions (PDF, record payment, cancel)
- **Proforma invoice page** — list + create proforma invoices (reuse invoice form with documentType=PROFORMA)
- **Payment-In and Payment-Out pages** — list views with filters + PaymentModal for recording payments
- **Server-side PDF generation** — HTML template with Bizotic branding, GST breakdown, generate via API endpoint
- **Email invoice endpoint** — send invoice PDF to client via Nodemailer
- **Expenses module** — admin + BDM pages for expense tracking with receipt upload
- **Billing activity logging** — log all billing actions to Activity model
- **Invoice notifications** — notify on invoice created/sent/paid/overdue events
- **Revenue analytics** — monthly paid/overdue breakdown, by-client revenue endpoints
- **Dashboard billing stats** — Total Invoiced, Collected, Outstanding, Overdue cards
- **BDM billing pages** — mirror admin billing pages scoped to BDM's own clients

## Non-goals

- Purchase invoices / purchase orders (sell-side only for now)
- Multi-currency support
- Inventory management beyond stock quantity tracking
- E-way bill / GST return filing integration
- Custom invoice template editor

## Capabilities

### New Capabilities
- `invoice-crud-api`: Complete invoice single-resource API (GET/PUT/DELETE by ID)
- `invoice-creation-ui`: Sale invoice creation form with line items editor, party search, GST calculations
- `invoice-detail-ui`: Invoice detail page with GST breakdown, payment timeline, and action buttons
- `proforma-invoices`: Proforma invoice listing and creation (reuses invoice form)
- `payment-recording`: Payment-In/Payment-Out pages and PaymentModal component
- `invoice-pdf`: Server-side PDF generation with Bizotic-branded template
- `invoice-email`: Email invoice with PDF attachment via Nodemailer
- `expenses-module`: Expense CRUD API + admin/BDM expense pages with receipt upload
- `billing-analytics`: Revenue analytics endpoints + dashboard billing stats cards
- `billing-activity`: Activity logging and notifications for billing events
- `item-crud-completion`: Complete item/category/unit CRUD (PUT/DELETE/POST gaps)

### Modified Capabilities
_(none — no existing spec-level requirements are changing)_

## Impact

- **API routes**: ~12 new/modified route files under `/api/invoices/`, `/api/items/`, `/api/expenses/`
- **UI pages**: ~10 new pages under `/admin/billing/` and `/bdm/billing/`
- **Components**: ~5 new shared components (LineItemsEditor, PaymentModal, StatusBadge, InvoiceSummaryCard, InvoiceTemplate)
- **Libraries**: New `src/lib/generatePdf.js`, `src/lib/invoiceTemplate.js`, `src/lib/billingActivity.js`
- **Dependencies**: puppeteer (or lighter alternative like pdf-lib) for PDF, nodemailer for email
- **Database**: No schema changes needed (all models already exist)
