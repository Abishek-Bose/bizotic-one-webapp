# launch-trust-polish Spec

## Purpose

Make the product safe and trustworthy to launch for its target market: remove the unsupported e-invoice/IRN action, keep marketing and module labelling truthful, strip third-party template attribution from shipped source, and replace native browser confirms with branded in-app confirmations for destructive actions.

## Requirements

### Requirement: No e-invoice action (out of scope for the target market)
The system SHALL NOT offer an e-invoice/IRN action in the invoicing UI, and SHALL NOT produce or display a generated IRN. The standard invoice (with PDF and share link) is the supported output, which is legally valid for organizations below the mandatory e-invoice threshold.

#### Scenario: Viewing an invoice
- **WHEN** a user views an invoice in the billing UI
- **THEN** no e-invoice/IRN action is presented and the standard invoice (PDF / share link) is available

#### Scenario: E-invoice endpoint does not yield a valid IRN
- **WHEN** the legacy e-invoice path is invoked
- **THEN** it does not return a value that is presented anywhere as a valid IRN

### Requirement: Truthful marketing and module labelling
The system's public marketing and in-app module surfaces SHALL only claim capabilities that are actually implemented, and SHALL NOT display fabricated testimonials or trust logos.

#### Scenario: No fabricated social proof
- **WHEN** the marketing site renders
- **THEN** it shows no fabricated customer testimonials or fictional company logos

#### Scenario: Unbuilt capabilities not claimed as live
- **WHEN** marketing or in-app copy describes GST reconciliation or live e-invoicing
- **THEN** it does not present them as available while they are not implemented

#### Scenario: Tracker pages labelled honestly
- **WHEN** a user opens the Income Tax, Audit, Balance Sheet, or CA Certificate overview
- **THEN** the page is clearly presented as a task tracker/shortcut, not as a full filing/computation module

### Requirement: No third-party template attribution
The system SHALL NOT contain third-party UI-template attribution in shipped source.

#### Scenario: Template credit removed
- **WHEN** the global stylesheet is inspected
- **THEN** it contains no third-party template attribution comment

### Requirement: Branded confirmation for destructive actions
The system SHALL use a branded in-app confirmation for destructive actions rather than the browser's native confirm dialog.

#### Scenario: Deleting a task
- **WHEN** a user deletes a task
- **THEN** a branded confirmation dialog is shown instead of the browser native confirm
