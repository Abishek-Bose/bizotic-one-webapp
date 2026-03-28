## ADDED Requirements

### Requirement: Get single invoice by ID
The system SHALL return a single invoice with all related data (line items, client, payments, creator) when requested by ID via GET `/api/invoices/[id]`.

#### Scenario: Successful retrieval
- **WHEN** an authenticated user sends GET to `/api/invoices/123`
- **THEN** the system returns the invoice with nested invoiceItems, client details, payments array, and createdBy user info

#### Scenario: Invoice not found
- **WHEN** a user requests a non-existent invoice ID
- **THEN** the system returns 404 with error message

#### Scenario: BDM can only view own invoices
- **WHEN** a BDM user requests an invoice created by another user
- **THEN** the system returns 403

### Requirement: Update invoice
The system SHALL allow updating an invoice via PUT `/api/invoices/[id]`, including line items replacement, only when the invoice is in DRAFT status.

#### Scenario: Update draft invoice
- **WHEN** a user sends PUT with updated fields and line items to a DRAFT invoice
- **THEN** the system deletes existing line items, creates new ones, recalculates totals using GST lib, and returns the updated invoice

#### Scenario: Cannot update non-draft invoice
- **WHEN** a user attempts to PUT an invoice with status SENT or PAID
- **THEN** the system returns 400 with "Cannot edit a non-draft invoice"

### Requirement: Delete (cancel) invoice
The system SHALL allow cancelling an invoice via DELETE `/api/invoices/[id]`, setting status to CANCELLED rather than hard deleting.

#### Scenario: Cancel a draft invoice
- **WHEN** a user sends DELETE to a DRAFT invoice
- **THEN** the system sets status to CANCELLED and returns success

#### Scenario: Cannot cancel a fully paid invoice
- **WHEN** a user sends DELETE to a PAID invoice
- **THEN** the system returns 400 with "Cannot cancel a fully paid invoice"
