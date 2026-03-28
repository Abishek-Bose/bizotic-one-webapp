## ADDED Requirements

### Requirement: Billing activity logging
The system SHALL log all billing mutations to the Activity model via a centralized `logBillingActivity()` utility.

#### Scenario: Invoice created
- **WHEN** a new invoice is created via the API
- **THEN** an Activity record is created with action "INVOICE_CREATED", details including invoice number and amount, and the creator's userId

#### Scenario: Payment recorded
- **WHEN** a payment is recorded against an invoice
- **THEN** an Activity record is created with action "PAYMENT_RECORDED", details including receipt number, amount, and payment mode

#### Scenario: Invoice cancelled
- **WHEN** an invoice is cancelled
- **THEN** an Activity record is created with action "INVOICE_CANCELLED"

### Requirement: Billing notifications
The system SHALL create notifications for billing events sent to relevant users.

#### Scenario: Invoice sent notification
- **WHEN** an invoice is emailed to a client
- **THEN** a notification is created for the invoice creator confirming the email was sent

#### Scenario: Overdue invoice notification
- **WHEN** an invoice's due date passes without full payment
- **THEN** a notification is created for the invoice creator and admin users alerting them to the overdue invoice

### Requirement: Overdue detection in cron
The system SHALL check for overdue invoices in the existing deadline-reminders cron job and update their status to OVERDUE.

#### Scenario: Mark invoice overdue
- **WHEN** the cron job runs and finds a SENT invoice past its dueDate with outstanding balance
- **THEN** the invoice status is updated to OVERDUE and a notification is created
