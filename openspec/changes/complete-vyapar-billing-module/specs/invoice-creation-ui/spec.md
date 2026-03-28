## ADDED Requirements

### Requirement: Invoice creation form page
The system SHALL provide a full-page form at `/admin/billing/new` for creating sale invoices with all Vyapar-style fields.

#### Scenario: Load empty invoice form
- **WHEN** a user navigates to `/admin/billing/new`
- **THEN** the system displays a form with: Credit/Cash toggle, party search field, auto-generated invoice number (BZ/FY/XXX format), invoice date picker, state of supply dropdown, empty line items table, and Save as Draft / Save & Send buttons

#### Scenario: Create invoice with document type parameter
- **WHEN** a user navigates to `/admin/billing/new?type=ESTIMATE`
- **THEN** the form pre-selects ESTIMATE as document type and adjusts labels accordingly (e.g., "Reference No" instead of "Invoice No")

### Requirement: Party search in invoice form
The system SHALL allow searching for clients by name or phone number within the invoice form.

#### Scenario: Search and select party
- **WHEN** a user types a client name in the party search field
- **THEN** the system shows matching clients in a dropdown, and selecting one auto-fills party details and state of supply

### Requirement: Line items editor
The system SHALL provide a dynamic line items table component (`LineItemsEditor`) for adding invoice items.

#### Scenario: Add a line item by searching items catalog
- **WHEN** a user clicks "ADD ROW" and searches for an item name
- **THEN** the system shows matching items from the catalog, and selecting one auto-fills HSN code, unit, rate, and tax percentage

#### Scenario: Manual line item entry
- **WHEN** a user adds a row without selecting from catalog
- **THEN** the user can manually enter description, HSN code, quantity, unit, rate, and tax percentage

#### Scenario: Tax calculation per row
- **WHEN** a user enters quantity and rate with tax percentage
- **THEN** the system calculates CGST/SGST or IGST based on GST type and displays per-row tax and total

#### Scenario: With/Without tax toggle per row
- **WHEN** a user toggles "With Tax" on a line item
- **THEN** the entered price is treated as tax-inclusive and the system back-calculates the base price

### Requirement: Invoice totals and round off
The system SHALL calculate and display subtotal, total GST, grand total, and optional round off.

#### Scenario: Round off enabled
- **WHEN** a user checks the "Round Off" checkbox
- **THEN** the grand total is rounded to the nearest rupee and the round-off amount is displayed

### Requirement: Save invoice
The system SHALL submit the invoice to POST `/api/invoices` and redirect to the invoice detail page on success.

#### Scenario: Save as draft
- **WHEN** a user clicks "Save as Draft"
- **THEN** the invoice is created with status DRAFT and user is redirected to `/admin/billing/[id]`

#### Scenario: Validation error
- **WHEN** a user submits without selecting a party or adding line items
- **THEN** the system shows validation errors inline without submitting
