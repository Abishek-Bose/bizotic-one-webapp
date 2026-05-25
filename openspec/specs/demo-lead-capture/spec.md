# demo-lead-capture Spec

## Purpose

Capture inbound demo interest from unauthenticated visitors as global, org-independent leads: collect a demo request from a public contact page, verify the requester's phone via WhatsApp OTP (degrading gracefully when messaging is unconfigured), notify sales, and let admins triage the resulting leads — while supporting marketing pages remain reachable without authentication.

## Requirements

### Requirement: Public demo request
The system SHALL let an unauthenticated visitor submit a demo request (full name, phone, firm size, product interest) from a public `/contact` page, persisting it as a global lead independent of any organization.

#### Scenario: Submitting a demo request
- **WHEN** a visitor submits the demo form with a name and a valid phone number
- **THEN** the system creates a `DemoRequest` record with status unverified
- **AND** initiates a WhatsApp OTP to the supplied phone number

#### Scenario: Invalid phone rejected
- **WHEN** the phone number is missing or malformed
- **THEN** the system rejects the submission without creating a record

### Requirement: WhatsApp OTP verification
The system SHALL verify the demo requester's phone via a time-limited 6-digit WhatsApp OTP, and messaging failures SHALL NOT prevent the request from being recorded.

#### Scenario: Successful verification
- **WHEN** the requester submits the correct, unexpired OTP
- **THEN** the `DemoRequest` is marked verified
- **AND** sales is notified via WhatsApp and email

#### Scenario: Messaging provider unconfigured
- **WHEN** no WhatsApp provider is configured and a demo request is submitted
- **THEN** the request is still saved and the flow degrades gracefully without throwing a server error

#### Scenario: Wrong or expired OTP
- **WHEN** the submitted OTP is incorrect or expired
- **THEN** verification fails and the request remains unverified

### Requirement: Admin triage of demo requests
The system SHALL provide an admin-only view listing demo requests with their verification status for follow-up.

#### Scenario: Admin views leads
- **WHEN** an admin opens the demo-requests page
- **THEN** they see demo requests with name, phone, firm size, product, status and timestamp

#### Scenario: Non-admin blocked
- **WHEN** a non-admin requests the demo-requests data
- **THEN** the system denies access

### Requirement: Supporting marketing pages
The system SHALL serve public `/contact` and `/solutions` pages without authentication.

#### Scenario: Pages reachable unauthenticated
- **WHEN** an unauthenticated visitor navigates to `/contact` or `/solutions`
- **THEN** each page renders without redirecting to login
