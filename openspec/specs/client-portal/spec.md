# client-portal Spec

## Purpose

Give a firm's clients a self-service portal on an authentication lane fully separate from staff: passwordless OTP login via staff-issued invites, with every portal request scoped to a single client within a single organization, and portal pages for service status, invoices, and documents.

## Requirements

### Requirement: Separate client portal auth lane
The system SHALL authenticate portal users (a firm's clients) on a lane fully separate from staff: a distinct `portal_token` cookie with a portal audience claim, resolved independently of staff auth. A portal token SHALL NOT authenticate any staff route, and a staff token SHALL NOT authenticate any portal route.

#### Scenario: Portal token rejected by staff routes
- **WHEN** a request presents a portal token to a staff API route
- **THEN** the staff resolver treats it as unauthenticated

#### Scenario: Staff token rejected by portal routes
- **WHEN** a request presents a staff token to a portal API route
- **THEN** the portal resolver treats it as unauthenticated

#### Scenario: Proxy gates portal paths
- **WHEN** an unauthenticated visitor requests a `/portal` page (other than the portal login)
- **THEN** the proxy redirects them to the portal login

### Requirement: Passwordless client login and invites
The system SHALL let staff enable portal access for a client and invite them, and SHALL log clients in by a time-limited email OTP — no shared password.

#### Scenario: Staff enables and invites a client
- **WHEN** a staff member enables portal access for a client
- **THEN** a portal user is created for that client's email and an invite email is sent

#### Scenario: Client logs in with OTP
- **WHEN** an invited client requests a login code and submits the correct, unexpired OTP
- **THEN** a `portal_token` is issued scoped to that client and organization

#### Scenario: Wrong or expired OTP
- **WHEN** the OTP is incorrect or expired
- **THEN** login fails and no portal token is issued

### Requirement: Portal data is scoped to one client within one organization
The system SHALL ensure every portal data request is filtered by both the authenticated organization and client taken from the verified token, never from request input.

#### Scenario: Portal user sees only their own data
- **WHEN** a portal user for client A requests their service status, invoices, or documents
- **THEN** only client A's records within client A's organization are returned

#### Scenario: Cross-client access denied
- **WHEN** a portal user for client A requests a record belonging to client B (e.g. by guessing an id)
- **THEN** the system returns nothing / denies access

#### Scenario: Portal cannot reach staff-only data
- **WHEN** a portal user requests a staff-only resource (other clients, team, settings)
- **THEN** access is denied

### Requirement: Portal pages
The system SHALL provide portal pages for service status (GST filings and tasks, read-only), invoices (list and PDF download), and documents (upload and download).

#### Scenario: Viewing status
- **WHEN** a portal user opens the status page
- **THEN** they see their GST filing and task statuses, read-only

#### Scenario: Downloading an invoice
- **WHEN** a portal user opens one of their invoices
- **THEN** they can download its PDF

#### Scenario: Uploading a document
- **WHEN** a portal user uploads a document
- **THEN** it is stored against their client record and is downloadable by them and by the firm's staff
