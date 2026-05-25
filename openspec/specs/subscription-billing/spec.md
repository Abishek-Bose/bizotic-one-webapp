# subscription-billing Spec

## Purpose

Provide SaaS subscription billing for organizations: a plan catalog, one active subscription per organization backed by Razorpay, webhook reconciliation with replay protection, and persisted billing invoices/payments separate from the customer-facing invoicing module.

## Requirements

### Requirement: Plan catalog
The system SHALL define a catalog of subscription plans (BASIC, STANDARD, BUSINESS, ENTERPRISE), each available in monthly and annual billing cycles, with associated limits.

#### Scenario: Plans available on pricing page
- **WHEN** the pricing page loads
- **THEN** all active plans are displayed with their monthly and annual prices and limits

#### Scenario: Plan defines limits
- **WHEN** a plan is created or seeded
- **THEN** it records its user limit, workboard limit, and GST notice-fetch credit allotment

### Requirement: Organization subscription lifecycle
The system SHALL maintain one active Subscription per organization, reflecting trialing, active, past-due, paused, or cancelled status, backed by Razorpay as the source of truth.

#### Scenario: Trial starts on onboarding
- **WHEN** an organization completes onboarding
- **THEN** a Subscription is created on the BASIC plan with status `trialing`

#### Scenario: Checkout creates a Razorpay subscription
- **WHEN** an owner selects a paid plan and billing cycle
- **THEN** the system creates a Razorpay subscription and returns a checkout URL

#### Scenario: Subscription reflected after payment
- **WHEN** Razorpay confirms an active subscription
- **THEN** the organization's Subscription status becomes `active` with the correct plan and current period end

### Requirement: Webhook reconciliation
The system SHALL reconcile subscription state from Razorpay webhooks, verifying authenticity and processing each event at most once.

#### Scenario: Valid webhook updates state
- **WHEN** a Razorpay webhook with a valid signature for `subscription.charged` is received
- **THEN** the system records the payment and extends the subscription period

#### Scenario: Invalid signature rejected
- **WHEN** a webhook arrives with an invalid HMAC signature
- **THEN** the system rejects it without changing any state

#### Scenario: Duplicate event ignored
- **WHEN** a webhook event with an already-processed event id is received
- **THEN** the system ignores it without double-applying the effect

#### Scenario: Cancellation downgrades access
- **WHEN** a `subscription.cancelled` webhook is received
- **THEN** the subscription status becomes `cancelled` and plan limits revert to the free/expired tier at period end

### Requirement: Billing records
The system SHALL persist billing invoices and payments per organization, separate from the customer-facing invoicing module.

#### Scenario: Payment recorded
- **WHEN** a subscription charge succeeds
- **THEN** a BillingInvoice and BillingPayment are recorded against the organization
