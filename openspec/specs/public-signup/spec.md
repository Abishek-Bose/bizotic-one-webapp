# public-signup Spec

## Purpose

Enable self-serve onboarding: an unauthenticated visitor can create a new organization and its first owner account, verify their email, complete a first-run onboarding wizard, and start a trial — while public marketing/signup/verification routes remain reachable without authentication.

## Requirements

### Requirement: Self-serve organization signup
The system SHALL allow an unauthenticated visitor to create a new organization and its first owner account through a public signup endpoint, provisioning the organization, owner user, and role/permission seed atomically.

#### Scenario: Successful signup
- **WHEN** a visitor submits a valid email, password, and firm name to `POST /api/auth/signup`
- **THEN** the system creates an Organization, a `org-owner` user with `emailVerified` false, and seeds the organization's roles/permissions in a single transaction
- **AND** an email-verification message is sent via SES

#### Scenario: Duplicate email rejected
- **WHEN** a visitor signs up with an email already in use
- **THEN** the system rejects the request without creating an organization

#### Scenario: Partial failure leaves no half-created organization
- **WHEN** any step of provisioning fails
- **THEN** the transaction rolls back and no Organization or user is persisted

### Requirement: Email verification
The system SHALL require new owners to verify their email address via a time-limited token before full access is granted.

#### Scenario: Verifying with a valid token
- **WHEN** the owner opens the verification link with a valid, unexpired token
- **THEN** the account is marked `emailVerified` true

#### Scenario: Unverified user is gated
- **WHEN** an unverified owner logs in
- **THEN** the system routes them to a verification-required state and restricts access until verified

#### Scenario: Expired or invalid token
- **WHEN** a verification token is expired or does not match
- **THEN** verification fails and the user can request a new token

### Requirement: Onboarding wizard
The system SHALL present a first-run onboarding wizard that collects firm name, GSTIN, and team size, and starts the organization on a trial subscription.

#### Scenario: Completing onboarding
- **WHEN** a verified owner completes the onboarding wizard
- **THEN** the organization profile is updated with firm name, GSTIN, and team size
- **AND** a trial subscription on the BASIC plan is started
- **AND** the owner is routed to the dashboard

#### Scenario: Onboarding required before app use
- **WHEN** a verified owner who has not completed onboarding visits an app route
- **THEN** the system redirects them to the onboarding wizard

### Requirement: Public routes are reachable without authentication
The system SHALL allow unauthenticated access to marketing, signup, and verification routes, while continuing to gate authenticated app routes.

#### Scenario: Visitor reaches signup
- **WHEN** an unauthenticated visitor navigates to `/signup` or a marketing route
- **THEN** the request is served without redirecting to `/login`

#### Scenario: App routes still protected
- **WHEN** an unauthenticated visitor navigates to an app route
- **THEN** the system redirects them to `/login`
