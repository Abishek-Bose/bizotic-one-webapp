## ADDED Requirements

### Requirement: Payment-In list page
The system SHALL display a list of incoming payments at `/admin/billing/payment-in` with the SaleSubMenu sidebar.

#### Scenario: View payment-in list
- **WHEN** a user navigates to `/admin/billing/payment-in`
- **THEN** the system shows payments with direction=IN, filterable by date range and party, with columns: date, receipt no, party name, payment type, amount

### Requirement: Payment-Out list page
The system SHALL display a list of outgoing payments at `/admin/billing/payment-out` with the SaleSubMenu sidebar.

#### Scenario: View payment-out list
- **WHEN** a user navigates to `/admin/billing/payment-out`
- **THEN** the system shows payments with direction=OUT, filterable by date range and party

### Requirement: PaymentModal component
The system SHALL provide a modal form for recording payments, usable from payment pages and invoice detail.

#### Scenario: Record payment-in
- **WHEN** a user clicks "Add Payment" on payment-in page
- **THEN** a modal opens with: party search (name/phone), auto-generated receipt number, date picker, payment type dropdown (Cash/UPI/Bank/Cheque), description field, attachment upload (Cloudinary), amount field, and Save button

#### Scenario: Record payment-out
- **WHEN** a user opens PaymentModal with direction=OUT
- **THEN** the same form appears but submits with direction=OUT

#### Scenario: Link payment to invoice
- **WHEN** PaymentModal is opened from an invoice detail page
- **THEN** the client is pre-selected, invoiceId is attached, and amount defaults to outstanding balance

### Requirement: Payment attachment upload
The system SHALL allow uploading a receipt photo/document via Cloudinary when recording a payment.

#### Scenario: Upload receipt
- **WHEN** a user clicks the camera/upload icon in PaymentModal and selects a file
- **THEN** the file is uploaded to Cloudinary and the URL is saved with the payment
