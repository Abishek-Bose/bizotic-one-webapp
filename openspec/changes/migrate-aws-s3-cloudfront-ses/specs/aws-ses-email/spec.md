## ADDED Requirements

### Requirement: SES client initialization
The system SHALL create a shared SES client instance in `src/lib/ses.js` configured with `AWS_REGION` from environment variables. The `SES_FROM_EMAIL` environment variable SHALL define the default sender address.

#### Scenario: SES client is available
- **WHEN** any API route or lib file imports from `src/lib/ses.js`
- **THEN** a configured SESClient instance is available for use

### Requirement: Send plain HTML email via SES
The system SHALL provide a `sendMail({ to, subject, html })` function that sends an HTML email using SES `SendEmailCommand`.

#### Scenario: Successful email send
- **WHEN** `sendMail` is called with valid recipient, subject, and HTML body
- **THEN** the email is sent via SES from the `SES_FROM_EMAIL` address

#### Scenario: SES not configured
- **WHEN** `sendMail` is called but `AWS_REGION` or `SES_FROM_EMAIL` is missing
- **THEN** the email is skipped and a warning is logged to console

#### Scenario: SES send failure
- **WHEN** SES returns an error (invalid recipient, throttled, etc.)
- **THEN** the error is logged but SHALL NOT crash the calling API route

### Requirement: Send email with PDF attachment via SES
The system SHALL provide a `sendMailWithAttachment({ to, subject, html, attachments })` function that sends an email with file attachments using SES `SendRawEmailCommand` with MIME encoding.

#### Scenario: Send invoice email with PDF attachment
- **WHEN** `sendMailWithAttachment` is called with a PDF buffer attachment
- **THEN** the email is sent with the PDF as a MIME attachment with correct `Content-Type: application/pdf`

#### Scenario: Multiple attachments
- **WHEN** `sendMailWithAttachment` is called with multiple attachments
- **THEN** all attachments are included in the MIME multipart message

### Requirement: Email transport replacement in email.js
The `src/lib/email.js` file SHALL replace its Nodemailer transport with the SES `sendMail` function from `src/lib/ses.js`. All exported email functions (`sendTaskAssignedEmail`, `sendStatusChangeEmail`, `sendDeadlineReminderEmail`, `sendProfileRequestEmail`) SHALL continue to work with identical HTML templates.

#### Scenario: Send task assigned email via SES
- **WHEN** a BDM creates a task and `sendTaskAssignedEmail` is called
- **THEN** the team leader receives an HTML email via SES with task details

#### Scenario: Send status change email via SES
- **WHEN** a task status is updated and `sendStatusChangeEmail` is called
- **THEN** the BDM receives an HTML email via SES with the status change

#### Scenario: Send deadline reminder via SES
- **WHEN** the cron endpoint runs and `sendDeadlineReminderEmail` is called
- **THEN** the team leader/BDM receives a reminder email via SES

#### Scenario: Send profile request email via SES
- **WHEN** a user requests a profile change and `sendProfileRequestEmail` is called
- **THEN** the admin receives a notification email via SES

### Requirement: Invoice email with attachment via SES
The invoice send API route SHALL use `sendMailWithAttachment` from `src/lib/ses.js` to send invoice PDFs to clients, replacing the Nodemailer transporter.

#### Scenario: Send invoice PDF to client
- **WHEN** `POST /api/invoices/{id}/send` is called
- **THEN** the invoice PDF is generated and sent to the client's email as an attachment via SES

### Requirement: Test email endpoint via SES
The test email API route SHALL use `sendMail` from `src/lib/ses.js` instead of creating a Nodemailer transporter, and SHALL check for SES configuration instead of SMTP credentials.

#### Scenario: Send test email
- **WHEN** admin calls `POST /api/email/test` with a recipient address
- **THEN** a test email is sent via SES and a success response is returned

#### Scenario: SES not configured
- **WHEN** admin calls `POST /api/email/test` but SES is not configured
- **THEN** a 500 error is returned indicating email is not configured
