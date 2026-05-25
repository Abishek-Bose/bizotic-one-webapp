# whatsapp-automation Spec

## Purpose

Let each organization opt into WhatsApp automation — GST-deadline reminders, payment nudges, and broadcast campaigns — with per-org settings (off by default), per-client consent and opt-out, idempotent key-gated cron reminders, bounded opt-out-filtered broadcasts, and full audit logging, all scoped to the caller's organization.

## Requirements

### Requirement: Per-organization automation settings
The system SHALL let an organization enable or disable each WhatsApp automation (deadline reminders, payment nudges, broadcasts) and configure its sender, defaulting to off.

#### Scenario: Toggle an automation
- **WHEN** an admin enables GST deadline reminders
- **THEN** the setting is saved for that organization and reminders begin sending on schedule

#### Scenario: Disabled by default
- **WHEN** an organization has not configured WhatsApp automation
- **THEN** no automated messages are sent

### Requirement: Consent and opt-out
The system SHALL honor per-client opt-out and SHALL not send automated WhatsApp messages to opted-out clients; broadcasts SHALL include opt-out guidance.

#### Scenario: Opted-out client skipped
- **WHEN** a reminder run or broadcast targets a client who has opted out
- **THEN** that client is skipped (optionally emailed instead)

#### Scenario: Opt-out honored going forward
- **WHEN** a client opts out
- **THEN** subsequent automated WhatsApp sends to that client are suppressed

### Requirement: Automated reminders
The system SHALL send scheduled GST-deadline reminders and invoice/payment nudges to eligible clients, sending each reminder at most once per client per period.

#### Scenario: Deadline reminder sent once
- **WHEN** the reminders job runs and a client has an upcoming enabled GST deadline not yet reminded for that period
- **THEN** one reminder is sent and recorded so a later run does not resend it

#### Scenario: Cron requires the key
- **WHEN** the reminders endpoint is called without the correct key
- **THEN** the request is rejected

#### Scenario: Provider failure is non-fatal
- **WHEN** sending to one recipient fails
- **THEN** the run records the failure and continues with the remaining recipients

### Requirement: Broadcast campaigns
The system SHALL let staff send a bounded WhatsApp broadcast to a selected, opt-out-filtered client list, recording each send.

#### Scenario: Broadcast to a list
- **WHEN** staff send a broadcast to a selected client segment
- **THEN** opted-out clients are excluded, messages are sent rate-aware, and each send is logged

#### Scenario: Audit log written
- **WHEN** any automated or broadcast message is sent
- **THEN** an audit record (organization, client, template, status) is stored

### Requirement: Organization-scoped messaging
The system SHALL scope all WhatsApp settings, recipients and logs to the caller's organization.

#### Scenario: No cross-org sends or logs
- **WHEN** an organization runs reminders or broadcasts
- **THEN** only its own clients are targeted and only its own logs are visible
