## ADDED Requirements

### Requirement: Server-side PDF generation
The system SHALL generate a professional PDF invoice via GET `/api/invoices/[id]/pdf`.

#### Scenario: Generate PDF for a sale invoice
- **WHEN** a user or system requests GET `/api/invoices/123/pdf`
- **THEN** the system generates a PDF with: Bizotic branding/logo, invoice number, date, party details (name, GSTIN, address), line items table (item, HSN, qty, unit, rate, tax, total), GST breakdown (CGST/SGST or IGST), subtotal, round off, grand total, payment status, and returns the PDF as a downloadable file

#### Scenario: PDF for estimate
- **WHEN** PDF is requested for a document with type ESTIMATE
- **THEN** the header shows "Estimate/Quotation" instead of "Tax Invoice" and reference number instead of invoice number

### Requirement: Invoice HTML template
The system SHALL use a reusable template function in `src/lib/invoiceTemplate.js` that accepts invoice data and returns structured content for PDF rendering.

#### Scenario: Template renders all fields
- **WHEN** the template is called with a complete invoice object
- **THEN** it produces output containing all invoice fields, properly formatted currency values, and GST calculations

### Requirement: Download PDF from UI
The system SHALL provide a "Download PDF" button on the invoice detail page that triggers PDF generation and browser download.

#### Scenario: Click download
- **WHEN** a user clicks "Download PDF" on an invoice detail page
- **THEN** the browser downloads the generated PDF file named `Invoice-{number}.pdf`
