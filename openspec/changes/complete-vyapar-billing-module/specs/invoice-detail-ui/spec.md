## ADDED Requirements

### Requirement: Invoice detail page
The system SHALL display a read-only invoice detail page at `/admin/billing/[id]` showing all invoice data.

#### Scenario: View invoice details
- **WHEN** a user navigates to `/admin/billing/[id]`
- **THEN** the system displays: invoice header (number, date, status badge, party name), line items table with HSN, qty, unit, rate, tax, total per row, GST breakdown (CGST/SGST or IGST), subtotal, round off, grand total, and payment timeline

### Requirement: Invoice action buttons
The system SHALL provide contextual action buttons based on invoice status.

#### Scenario: Draft invoice actions
- **WHEN** viewing a DRAFT invoice
- **THEN** the system shows: Edit, Download PDF, Send Email, Record Payment, Cancel buttons

#### Scenario: Sent invoice actions
- **WHEN** viewing a SENT invoice
- **THEN** the system shows: Download PDF, Record Payment buttons (no Edit or Cancel)

#### Scenario: Paid invoice actions
- **WHEN** viewing a PAID invoice
- **THEN** the system shows only: Download PDF button

### Requirement: Payment timeline on invoice
The system SHALL display a chronological list of all payments recorded against the invoice.

#### Scenario: Invoice with partial payments
- **WHEN** viewing an invoice with 2 payments recorded
- **THEN** the system shows each payment with date, amount, mode, and receipt number, plus remaining balance

### Requirement: Record payment from invoice detail
The system SHALL open a PaymentModal when "Record Payment" is clicked, pre-filled with the invoice's client and outstanding balance.

#### Scenario: Record payment
- **WHEN** a user clicks "Record Payment" on an invoice with balance Rs. 5000
- **THEN** a modal opens with client pre-selected, amount pre-filled with 5000, and payment type dropdown
