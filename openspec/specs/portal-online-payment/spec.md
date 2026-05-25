# portal-online-payment Spec

## Purpose

Let a portal client pay an outstanding invoice online when online payment is configured, falling back to the firm's payment instructions otherwise and never presenting a broken payment action; and record a provider-confirmed payment against the correct invoice exactly once, idempotently, only when the provider signature is valid, attributed to the invoice's own organization and client.

## Requirements

### Requirement: Online invoice payment from the portal
The portal SHALL let a client pay an outstanding invoice online when online payment is configured, and SHALL otherwise show the firm's payment instructions; it SHALL never present a broken payment action.

#### Scenario: Pay online when configured
- **WHEN** online payment is configured and a client opens an outstanding invoice
- **THEN** a "Pay online" action is available that takes the client to a hosted payment page for that invoice's amount

#### Scenario: Not configured falls back to instructions
- **WHEN** online payment is not configured
- **THEN** the portal shows the firm's payment instructions instead of a pay action, and nothing errors

#### Scenario: Paid invoice has no pay action
- **WHEN** an invoice is already fully paid
- **THEN** no payment action is offered for it

### Requirement: Recording a confirmed payment
The system SHALL record a confirmed online payment against the correct invoice exactly once and update the invoice's payment status accordingly.

#### Scenario: Payment confirmed
- **WHEN** the payment provider confirms a successful payment for an invoice
- **THEN** a payment is recorded against that invoice and its status is updated to reflect the amount paid

#### Scenario: Idempotent confirmation
- **WHEN** the same payment confirmation is received more than once
- **THEN** the payment is recorded only once

#### Scenario: Confirmation is authenticated
- **WHEN** a payment confirmation is received
- **THEN** it is accepted only if its provider signature is valid

#### Scenario: Org-scoped recording
- **WHEN** a payment is recorded
- **THEN** it is attributed to the invoice's own organization and client
