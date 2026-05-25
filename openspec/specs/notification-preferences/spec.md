# notification-preferences Spec

## Purpose

Let each recipient (staff user or client portal user) choose, per alert event, which channels (in-app, email, WhatsApp) deliver that event to them, with an organization-default fallback that admins configure and a catalog default as the last resort. Admins can verify channel configuration with test sends, all preference reads and writes are organization-scoped, and the legacy global client WhatsApp opt-out remains a hard override.

## Requirements

### Requirement: Per-recipient channel preferences
The system SHALL let each staff user and each client portal user choose, per alert event, which channels (in-app, email, WhatsApp) deliver that event to them, with an organization-default fallback when the recipient has not chosen.

#### Scenario: Staff picks channels for one event
- **WHEN** a staff user selects channels for a specific event type on their notification settings page
- **THEN** their saved preferences are used for subsequent alerts of that event type to that user

#### Scenario: Client picks channels in the portal
- **WHEN** a client portal user selects channels for an event on their portal settings page
- **THEN** their saved preferences are used for subsequent alerts of that event type to that client

#### Scenario: Falling back to the org default
- **WHEN** a recipient has not set channels for an event
- **THEN** the organization-default channels for that event are used

#### Scenario: Falling back to the catalog default
- **WHEN** neither a per-recipient nor an organization-default row exists
- **THEN** the catalog default channels for that event are used

### Requirement: Admin sets organization defaults
The system SHALL let an organization admin configure default channels per event for the whole organization, separately for staff events and client events.

#### Scenario: Admin saves an org default
- **WHEN** an admin updates the org default channels for an event
- **THEN** the new defaults apply to every recipient in that organization who has no explicit preference for that event

#### Scenario: Non-admin cannot edit org defaults
- **WHEN** a non-admin user attempts to write org defaults
- **THEN** the request is refused

### Requirement: Admin can test a channel
The system SHALL let an admin send a test message on each channel (email / WhatsApp / in-app) to verify configuration without firing a real event.

#### Scenario: Test email
- **WHEN** an admin triggers a test on the email channel
- **THEN** a clearly-labelled test email is sent and the result is reported back

#### Scenario: Test WhatsApp / in-app
- **WHEN** an admin triggers a test on the WhatsApp or in-app channel
- **THEN** a clearly-labelled test message is sent on that channel and the result is reported back

### Requirement: Preferences are organization-scoped
All preference reads and writes SHALL be scoped to the caller's organization.

#### Scenario: No cross-org reads or writes
- **WHEN** a preference is read or written
- **THEN** only rows belonging to the caller's organization are returned or modified

### Requirement: Legacy client WhatsApp opt-out is honoured
The system SHALL continue to honour a client's existing global WhatsApp opt-out as a hard override of per-event WhatsApp preferences.

#### Scenario: Opted-out client never receives WhatsApp
- **WHEN** a client has the global WhatsApp opt-out set
- **THEN** no WhatsApp message is sent to that client regardless of per-event preferences
