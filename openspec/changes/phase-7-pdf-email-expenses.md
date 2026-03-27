# Phase 7 — PDF Generation, Email & Expenses

**Status:** NOT STARTED
**Goal:** Invoice PDF generation, email sending, and expense management UI

## Non-goals

- No bulk PDF generation
- No custom invoice template editor

## Dependencies

- Phase 5 (invoice detail page) should be complete for PDF download button
- Phase 4 task 4.6 (Expenses API) must be complete for expenses pages

## Tasks

### 7.1 Install puppeteer
- **Status:** TODO
- **Details:** `npm install puppeteer` for server-side HTML → PDF rendering.

### 7.2 Create invoice HTML template
- **Status:** TODO
- **Files:** `src/lib/invoiceTemplate.js`
- **Details:** HTML template with Bizotic branding, company info header, client details, line items table with HSN codes, GST breakdown (CGST/SGST or IGST), totals, payment terms, footer.

### 7.3 Create PDF generator
- **Status:** TODO
- **Files:** `src/lib/generatePdf.js`
- **Details:** Puppeteer render HTML → PDF buffer → upload to Cloudinary → return URL.

### 7.4 Add uploadBuffer to cloudinary utility
- **Status:** TODO
- **Files:** `src/lib/cloudinary.js`
- **Details:** Add uploadBuffer(buffer, folder) function for uploading PDF buffers.

### 7.5 Create PDF generation API
- **Status:** TODO
- **Files:** `src/app/api/billing/[id]/pdf/route.js`
- **Details:** GET → generate PDF from invoice data → return Cloudinary URL. Cache: store pdfUrl on Invoice model, regenerate only if invoice updated.

### 7.6 Create email send API
- **Status:** TODO
- **Files:** `src/app/api/billing/[id]/send/route.js`
- **Details:** POST → generate PDF (if not cached) → send email to client with PDF attachment via Nodemailer (existing email.js utility). Update invoice status to SENT.

### 7.7 Create Expenses pages
- **Status:** TODO
- **Files:** `src/app/(admin)/admin/expenses/page.js`, `src/app/(bdm)/bdm/expenses/page.js`
- **Details:** Expense list with filters (category, date range). Add expense form with receipt upload (Cloudinary). Category breakdown summary. Admin sees all expenses, BDM sees own.
