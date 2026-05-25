# trial-activation Spec

## Purpose

Drive newly signed-up organizations toward activation during their trial: surface a first-run onboarding checklist whose steps reflect live data, and send a scheduled, idempotent trial email drip that nudges organizations through key milestones until conversion.

## Requirements

### Requirement: Onboarding checklist
The system SHALL show new organizations a first-run checklist (add first client, sync first GSTIN, send first invoice) in the dashboard shell, with each step's completion derived from live data, until all steps are done or the checklist is dismissed.

#### Scenario: Steps reflect real progress
- **WHEN** an organization has added a client but no invoice yet
- **THEN** the "add first client" step shows complete and "send first invoice" shows incomplete

#### Scenario: Checklist hidden when complete
- **WHEN** all checklist steps are complete
- **THEN** the checklist no longer appears in the shell

#### Scenario: Dismissing the checklist
- **WHEN** a user dismisses the checklist
- **THEN** it stops appearing for that organization even if steps remain

### Requirement: Trial email drip
The system SHALL send a scheduled sequence of trial emails (welcome, GSTIN nudge, team nudge, status, trial-ending) to trialing organizations, sending each template at most once per organization.

#### Scenario: Welcome email at onboarding
- **WHEN** an organization completes onboarding
- **THEN** a day-0 welcome email is sent and recorded

#### Scenario: Cron sends the due email once
- **WHEN** the trial-email cron runs and an organization has reached the day for a template it has not yet received
- **THEN** that template is emailed and a sent-record is created so a later run does not resend it

#### Scenario: Cron is idempotent
- **WHEN** the trial-email cron runs twice on the same day
- **THEN** no organization receives a duplicate of any template

#### Scenario: Cron requires the key
- **WHEN** the cron endpoint is called without the correct `key`
- **THEN** the request is rejected
