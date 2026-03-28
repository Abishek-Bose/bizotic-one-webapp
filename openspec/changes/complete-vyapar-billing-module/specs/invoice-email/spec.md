## ADDED Requirements

### Requirement: Email invoice to client
The system SHALL send an invoice PDF as an email attachment via POST `/api/invoices/[id]/send`.

#### Scenario: Send invoice email
- **WHEN** a user triggers "Send Email" for an invoice whose client has an email address
- **THEN** the system generates the PDF, sends an email with the PDF attached, updates invoice status to SENT, and returns success

#### Scenario: Client has no email
- **WHEN** a user triggers send for an invoice whose client has no email
- **THEN** the system returns 400 with "Client has no email address"

#### Scenario: Email delivery failure
- **WHEN** the SMTP server rejects the email
- **THEN** the system returns 500 with error details, and does NOT change the invoice status

### Requirement: Email configuration
The system SHALL use Nodemailer with SMTP credentials from environment variables (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM).

#### Scenario: Missing SMTP config
- **WHEN** SMTP environment variables are not set
- **THEN** the send endpoint returns 500 with "Email not configured"
