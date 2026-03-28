## ADDED Requirements

### Requirement: Proforma invoice list page
The system SHALL display a list of proforma invoices at `/admin/billing/proforma` with the SaleSubMenu sidebar.

#### Scenario: View proforma invoices
- **WHEN** a user navigates to `/admin/billing/proforma`
- **THEN** the system shows a filtered list of invoices where documentType=PROFORMA, with summary card (total quotations, converted count), date filter, and table with date, reference no, party name, amount, status

### Requirement: Create proforma invoice
The system SHALL reuse the invoice creation form with documentType=PROFORMA.

#### Scenario: Create new proforma
- **WHEN** a user clicks "Add Proforma" on the proforma page
- **THEN** the system navigates to `/admin/billing/new?type=PROFORMA`

### Requirement: Convert proforma to sale invoice
The system SHALL allow converting a proforma invoice to a sale invoice via the existing `/api/invoices/[id]/convert` endpoint.

#### Scenario: Convert proforma
- **WHEN** a user clicks "Convert to Invoice" on a proforma detail page
- **THEN** the system creates a new SALE_INVOICE with the same line items and party, and marks the proforma as converted
